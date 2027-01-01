/*
 * Sessions over WebSocket. The host runs the simulation; the relay validates
 * messages, forwards them between the players of a session, and keeps the last
 * state of the run so that it survives its players.
 */
import { randomInt } from "node:crypto"
import type { IncomingMessage } from "node:http"
import type { Duplex } from "node:stream"
import { WebSocket, WebSocketServer } from "ws"
import { MAX_CHECKPOINT_BYTES, MAX_MESSAGE_BYTES, MAX_PLAYERS, SESSION_ENDPOINT, parseHello, parsePlayerMessage } from "@/game/net/protocol"
import { listedRoom, waveOf, type KeptRoom, type SessionRelay } from "./session-list.ts"
import { log } from "./log.ts"

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
/** Chat lines a player may send within the window; the rest is dropped. */
const CHAT_BURST = 5
const CHAT_WINDOW_MS = 5000
/**
 * Wrong room codes one address may try within the window. Codes are short
 * enough to guess at, so guessing must not scale: join is refused past this.
 */
const CODE_FAILS = 10
const CODE_WINDOW_MS = 10 * 60 * 1000
/**
 * Seconds between two pings. A lobby, or a run where nothing moves, sends
 * nothing: without the pings, a proxy in front of the server cuts the socket
 * as idle.
 */
const PING_INTERVAL_MS = 30_000
/**
 * Messages a socket may send before its welcome: a client waits for it, so
 * more is a flood, dropped rather than kept.
 */
const EARLY_MESSAGES = 32

/** Who plays in a room, as the sign-in knows them. */
export interface RoomMember {
  id: string
  name: string
  avatarUrl: string
}

/** What the relay tells about the rooms: the Discord bot listens. */
export interface RoomHooks {
  /** The member behind a connection, when signed in. */
  playerOf?: (request: IncomingMessage) => RoomMember | null
  /** The members of a room, whenever they change. */
  players?: (code: string, members: RoomMember[]) => void
  /** The room is gone for good: nobody can join it again. */
  closed?: (code: string) => void
}

/** What outlives the players: enough to open the session again. */
interface SavedRoom {
  nextId: number
  /** Seat of each player, by the key their browser keeps. */
  seats: Record<string, number>
  run: {
    seed: string
    difficulty: string
  } | null
  /** The run as the host last reported it. */
  checkpoint: unknown
  /** Asked by the host: a public game is listed for all. */
  public: boolean
  /** When the run started, in milliseconds; `null` while the squad waits. */
  startedAt: number | null
}

interface Room extends SavedRoom {
  players: Map<number, WebSocket>
  /** What each seated player wears, read from the store as they came in. */
  skins: Map<number, Record<string, string>>
  /** Who each seated player is, when the sign-in knows them. */
  members: Map<number, RoomMember | null>
  host: number
}

/** Where the rooms nobody is in wait. The store answers later: nothing here holds the server up for it. */
export interface RoomStore {
  saveRoom(code: string, data: string): Promise<void>
  loadRoom(code: string): Promise<string | null>
  removeRoom(code: string): Promise<void>
  /** Every room kept, for the public ones to be listed again after a restart. */
  loadRooms?(): Promise<string[]>
}

const memoryRooms = (): RoomStore => {
  const saved = new Map<string, string>()
  return {
    saveRoom: async (code, data) => void saved.set(code, data),
    loadRoom: async (code) => saved.get(code) ?? null,
    removeRoom: async (code) => void saved.delete(code),
    loadRooms: async () => [...saved.values()],
  }
}

/** A room as the store kept it, or `null` when it cannot be read. */
const read = (data: string): (SavedRoom & { code?: string }) | null => {
  try {
    return JSON.parse(data) as SavedRoom & { code?: string }
  } catch {
    return null
  }
}

/** The part of an HTTP(S) server that offers upgrades. */
export interface UpgradeServer {
  on(event: "upgrade", listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void): unknown
}

/** What a player wears, as the server read it. */
type SkinsOf = (request: IncomingMessage) => Record<string, string> | Promise<Record<string, string>>

export const attachSessionRelay = (
  server: UpgradeServer,
  allows: (request: IncomingMessage) => boolean = () => true,
  store: RoomStore = memoryRooms(),
  /** The skins of the player behind a connection, as this server knows them. */
  skinsOf: SkinsOf = () => ({}),
  hooks: RoomHooks = {},
): SessionRelay => {
  const rooms = new Map<string, Room>()
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_CHECKPOINT_BYTES })
  /** Wrong codes tried by each address, within the window. */
  const wrongCodes = new Map<string, number[]>()
  /** Sockets pinged whose pong has not come back yet. */
  const silent = new WeakSet<WebSocket>()
  /** Codes taken while a room opens or is reserved: two of them never share one. */
  const claimed = new Set<string>()
  /** Rooms being read back from the store: players coming back together get the same one. */
  const reviving = new Map<string, Promise<Room | undefined>>()
  /** The rooms nobody is in, kept by the store: listed until the game forgets them. */
  const dormant = new Map<string, KeptRoom>()

  // Read once: the rooms the server left are then listed, until a player joins them.
  void store
    .loadRooms?.()
    .then((kept) => {
      for (const data of kept) {
        const saved = read(data)
        // A private lobby nobody opened is nothing to come back to; a run under way is.
        if (!saved?.code || !(saved.public || saved.run !== null || saved.checkpoint !== null)) continue

        dormant.set(saved.code, {
          players: 0,
          public: saved.public === true,
          seats: saved.seats,
          run: saved.run,
          checkpoint: saved.checkpoint,
          startedAt: saved.startedAt ?? null,
        })
      }
    })
    .catch((error: unknown) => console.error("Reading the rooms failed", error))

  const memberOf = (room: Room, id: number) => room.members.get(id)?.id
  const keptOf = (room: Room): KeptRoom => ({
    players: room.players.size,
    public: room.public,
    seats: room.seats,
    run: room.run,
    checkpoint: room.checkpoint,
    startedAt: room.startedAt,
  })

  const codeBlocked = (address: string) => (wrongCodes.get(address) ?? []).filter((time) => Date.now() - time < CODE_WINDOW_MS).length >= CODE_FAILS

  const missedCode = (address: string) => {
    const at = Date.now()
    const recent = (wrongCodes.get(address) ?? []).filter((time) => at - time < CODE_WINDOW_MS)

    wrongCodes.set(address, [...recent, at])
  }

  const send = (socket: WebSocket, message: object) => socket.send(JSON.stringify(message))

  const refuse = (socket: WebSocket, reason: string) => {
    console.error(`Session refused: ${reason}`)
    send(socket, { type: "error", reason })
    socket.close()
  }

  const freshRoom = (): Room => ({
    players: new Map(),
    skins: new Map(),
    members: new Map(),
    host: 0,
    nextId: 0,
    seats: {},
    checkpoint: null,
    run: null,
    public: false,
    startedAt: null,
  })

  /** Runs `open` with a code no room uses, saved or live; the code is taken until `open` is done. */
  const withFreeCode = async <T>(open: (code: string) => Promise<T>): Promise<T> => {
    for (;;) {
      const code = Array.from({ length: 5 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("")

      if (rooms.has(code) || claimed.has(code)) continue

      claimed.add(code)

      try {
        if ((await store.loadRoom(code)) === null) return await open(code)
      } finally {
        claimed.delete(code)
      }
    }
  }

  /** Written at once, in the order asked, and without waiting for the answer.
  // The code travels with the room: the store keeps it hashed, and a game
  // has to be listed, and so named, before anybody joins it again. */
  const save = (code: string, { nextId, seats, run, checkpoint, public: open, startedAt }: Room) =>
    void store
      .saveRoom(code, JSON.stringify({ nextId, seats, run, checkpoint, public: open, startedAt, code }))
      .catch((error: unknown) => console.error("Saving a room failed", error))
  const forget = (code: string) => {
    log("room removed", { code })
    return void store.removeRoom(code).catch((error: unknown) => console.error("Forgetting a room failed", error))
  }

  const revive = (code: string) => {
    const underWay = reviving.get(code)

    if (underWay) return underWay

    const loading = store
      .loadRoom(code)
      .then((data) => {
        const saved = data === null ? null : read(data)

        if (!saved) return undefined

        const room: Room = {
          ...saved,
          public: saved.public === true,
          startedAt: saved.startedAt ?? null,
          players: new Map(),
          skins: new Map(),
          members: new Map(),
          host: 0,
        }
        rooms.set(code, room)
        dormant.delete(code)
        return room
      })
      .finally(() => reviving.delete(code))

    reviving.set(code, loading)
    return loading
  }

  /** The seat a player had, or the next free one. */
  const seatOf = (room: Room, player: string | undefined) => {
    const known = player === undefined ? undefined : room.seats[player]

    if (known !== undefined && !room.players.has(known)) return known

    const id = room.nextId++
    // A second window of the same browser gets a seat of its own.
    if (player !== undefined && known === undefined) room.seats[player] = id
    return id
  }

  const enter = async (
    socket: WebSocket,
    text: string,
    skins: Record<string, string> | Promise<Record<string, string>>,
    address: string,
    member: RoomMember | null,
  ) => {
    const hello = parseHello(text)

    if (!hello) return void refuse(socket, "Malformed message")
    // A join is a guess at a code: past the burst, the address has had its tries.
    if (hello.type !== "host" && codeBlocked(address)) return void refuse(socket, "Too many attempts")

    const worn = await skins

    const opened =
      hello.type === "host"
        ? await withFreeCode(async (code) => {
            const room = freshRoom()

            room.public = hello.public === true
            rooms.set(code, room)
            return { code, room }
          })
        : undefined
    const code = opened?.code ?? (hello.type === "join" ? hello.code.toUpperCase() : "")
    const room = opened?.room ?? rooms.get(code) ?? (await revive(code))

    if (!room) {
      missedCode(address)
      return void refuse(socket, "Unknown code")
    }
    if (room.players.size >= MAX_PLAYERS) {
      return void refuse(socket, "Session is full")
    }

    const id = seatOf(room, hello.player)
    const host = room.players.size === 0
    if (host) room.host = id
    send(socket, { type: "welcome", code, id, host, underway: room.checkpoint !== null, checkpoint: host ? room.checkpoint : undefined })
    log(opened ? "room hosted" : "room joined", { code, player: member?.id, seat: id, host, public: room.public })

    // Each learns who the others are: their name as the sign-in knows them, or nothing for one not signed in.
    const name = member?.name ?? null
    for (const [other, peer] of room.players) {
      send(socket, { type: "peer-joined", id: other, name: room.members.get(other)?.name ?? null })
      send(peer, { type: "peer-joined", id, name })
      send(socket, { type: "peer-skins", id: other, skins: room.skins.get(other) })
    }

    room.players.set(id, socket)
    room.skins.set(id, worn)
    room.members.set(id, member)

    for (const peer of room.players.values()) {
      send(peer, { type: "peer-skins", id, skins: worn })
    }
    // A run already under way: the newcomer goes straight into it.
    if (room.run) send(socket, { type: "start-run", ...room.run })
    // The room was found: whatever was guessed at before no longer counts.
    wrongCodes.delete(address)
    hooks.players?.(
      code,
      [...room.members.values()].filter((member): member is RoomMember => member !== null),
    )
    return { code, room, id }
  }

  /** The last one out freezes the run; a host who leaves is replaced. */
  const leave = (code: string, room: Room, id: number) => {
    if (!room.players.delete(id)) return

    const who = room.members.get(id)?.id

    room.skins.delete(id)
    room.members.delete(id)
    log("room left", { code, player: who, seat: id })

    for (const peer of room.players.values()) {
      send(peer, { type: "peer-left", id })
    }

    if (room.players.size === 0) {
      rooms.delete(code)
      // A public game stays listed, and open to whoever comes; a private lobby that never started has nothing to come back to.
      if (room.run === null && room.checkpoint === null && !room.public) {
        forget(code)
        hooks.closed?.(code)
        return
      }

      // The time it is kept starts now: the game stays listed, and comes back for whoever holds its code.
      save(code, room)
      const kept = keptOf(room)

      log("room saved", { code, public: room.public, wave: waveOf(kept.checkpoint), underway: kept.run !== null || kept.checkpoint !== null })
      dormant.set(code, kept)

      return
    }

    hooks.players?.(
      code,
      [...room.members.values()].filter((member): member is RoomMember => member !== null),
    )

    if (id !== room.host) return

    const present = [...room.players.keys()]
    room.host = Math.min(...present)
    log("room host changed", { code, player: memberOf(room, room.host), seat: room.host })
    send(room.players.get(room.host)!, { type: "promoted", present, checkpoint: room.checkpoint })
  }

  const forward = (code: string, room: Room, id: number, text: string, chatTimes: number[]) => {
    const message = parsePlayerMessage(text)
    const reject = () => console.error(`Message from player ${id} rejected`)

    if (!message) return reject()
    if (message.type !== "checkpoint" && text.length > MAX_MESSAGE_BYTES) {
      return reject()
    }
    if (message.type === "chat") {
      const now = Date.now()

      while (chatTimes.length && now - chatTimes[0] >= CHAT_WINDOW_MS) {
        chatTimes.shift()
      }

      if (chatTimes.length >= CHAT_BURST) return

      chatTimes.push(now)

      for (const peer of room.players.values()) {
        send(peer, { ...message, from: id })
      }

      return
    }
    if (message.type === "signal") {
      for (const [other, peer] of room.players) {
        if (other === id) continue
        if (message.to !== undefined && other !== message.to) continue

        send(peer, { type: "signal", from: id, data: message.data })
      }

      return
    }
    // Only a player sends inputs, and the host sends everything else.
    if ((message.type === "input") === (id === room.host)) return reject()
    if (message.type === "input") {
      send(room.players.get(room.host)!, { ...message, from: id })
      return
    }
    if (message.type === "checkpoint") {
      room.checkpoint = message.data

      if (message.data === null) {
        room.run = null
        dormant.delete(code)
        forget(code)
        hooks.closed?.(code)
      } else save(code, room)

      return
    }

    if (message.type === "start-run") {
      const { seed, difficulty } = message
      room.run = { seed, difficulty }
      room.checkpoint = null
      room.startedAt = Date.now()
      // Saved at once: a server that dies before the first checkpoint, two
      // seconds later, leaves the squad a room to come back to.
      save(code, room)
      log("run started", { code, difficulty, players: room.players.size })
    }

    for (const [other, peer] of room.players) {
      if (message.type === "start-run" || other !== room.host) {
        send(peer, message)
      }
    }
  }

  sockets.on("connection", (socket: WebSocket, request: IncomingMessage) => {
    const member = hooks.playerOf?.(request) ?? null
    let seat:
      | {
          code: string
          room: Room
          id: number
        }
      | undefined
    /** The hello is being read from the store: a second message cannot enter twice. */
    let entering = false
    /** What came meanwhile: read once the seat is given. */
    const early: string[] = []
    const chatTimes: number[] = []
    // An oversized or broken frame closes the socket; `close` cleans up.
    socket.on("error", (error) => console.error("Session socket", error))
    socket.on("pong", () => silent.delete(socket))
    socket.on("message", (data) => {
      const text = String(data)

      if (seat) return void forward(seat.code, seat.room, seat.id, text, chatTimes)
      if (entering) {
        if (early.length < EARLY_MESSAGES) early.push(text)
        return
      }

      entering = true
      void enter(socket, text, skinsOf(request), request.socket.remoteAddress ?? "", member)
        .then((found) => {
          seat = found
          // Closed while its seat was being given: nobody would come to free it.
          if (seat && socket.readyState !== WebSocket.OPEN) {
            leave(seat.code, seat.room, seat.id)
            seat = undefined
          }

          for (const text of early) {
            if (seat) forward(seat.code, seat.room, seat.id, text, chatTimes)
          }
        })
        .catch((error: unknown) => {
          console.error("Session failed", error)
          socket.close()
        })
    })
    socket.on("close", () => {
      if (seat) leave(seat.code, seat.room, seat.id)
    })
  })

  server.on("upgrade", (request, socket, head) => {
    // Other upgrades, such as Vite's reload socket, are left alone.
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== SESSION_ENDPOINT) return
    if (!allows(request)) {
      socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n")
      return
    }

    sockets.handleUpgrade(request, socket, head, (client) => sockets.emit("connection", client, request))
  })

  // A socket that missed two pings in a row is dead: the close event frees its seat.
  setInterval(() => {
    for (const socket of sockets.clients) {
      if (socket.readyState !== WebSocket.OPEN) continue

      if (silent.has(socket)) socket.terminate()
      else {
        silent.add(socket)
        socket.ping()
      }
    }
  }, PING_INTERVAL_MS).unref()

  /** Reserves a room nobody is in: the first player to join it hosts it. */
  const reserve = () =>
    withFreeCode(async (code) => {
      await store.saveRoom(
        code,
        JSON.stringify({
          nextId: 0,
          seats: {},
          run: null,
          checkpoint: null,
          public: false,
          startedAt: null,
          code,
        }),
      )
      log("room reserved", { code })
      return code
    })

  return {
    /** Sessions currently open. */
    get size() {
      return rooms.size
    },
    /** The games, those being played first: told to `player`, whose own are marked. */
    list: (player?: string) => [
      ...[...rooms].map(([code, room]) => listedRoom(code, keptOf(room), player)),
      ...[...dormant].map(([code, kept]) => listedRoom(code, kept, player)),
    ],
    reserve,
  }
}
