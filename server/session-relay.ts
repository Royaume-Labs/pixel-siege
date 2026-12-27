/*
 * Sessions over WebSocket. The host runs the simulation; the relay validates
 * messages, forwards them between the players of a session, and keeps the last
 * state of the run so that it survives its players.
 */
import { randomInt } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type WebSocket } from 'ws'
import { MAX_CHECKPOINT_BYTES, MAX_MESSAGE_BYTES, MAX_PLAYERS, SESSION_ENDPOINT, parseHello, parsePlayerMessage } from '../src/game/net/protocol.ts'

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Chat lines a player may send within the window; the rest is dropped. */
const CHAT_BURST = 5
const CHAT_WINDOW_MS = 5000
/**
 * Wrong room codes one address may try within the window. Codes are short
 * enough to guess at, so guessing must not scale: join is refused past this.
 */
const CODE_FAILS = 10
const CODE_WINDOW_MS = 10 * 60 * 1000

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
}

interface Room extends SavedRoom {
  players: Map<number, WebSocket>
  /** What each seated player wears, read from the store as they came in. */
  skins: Map<number, Record<string, string>>
  /** Who each seated player is, when the sign-in knows them. */
  members: Map<number, RoomMember | null>
  host: number
}

/** Where the rooms nobody is in wait. */
export interface RoomStore {
  saveRoom(code: string, data: string): void
  loadRoom(code: string): string | null
  removeRoom(code: string): void
}

function memoryRooms(): RoomStore {
  const saved = new Map<string, string>()
  return {
    saveRoom: (code, data) => void saved.set(code, data),
    loadRoom: (code) => saved.get(code) ?? null,
    removeRoom: (code) => void saved.delete(code),
  }
}

/** The part of an HTTP(S) server that offers upgrades. */
interface UpgradeServer {
  on(event: 'upgrade', listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void): unknown
}

export function attachSessionRelay(
  server: UpgradeServer,
  allows: (request: IncomingMessage) => boolean = () => true,
  store: RoomStore = memoryRooms(),
  /** The skins of the player behind a connection, as this server knows them. */
  skinsOf: (request: IncomingMessage) => Record<string, string> = () => ({}),
  hooks: RoomHooks = {},
) {
  const rooms = new Map<string, Room>()
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_CHECKPOINT_BYTES })
  /** Wrong codes tried by each address, within the window. */
  const wrongCodes = new Map<string, number[]>()

  const codeBlocked = (address: string) => (wrongCodes.get(address) ?? []).filter((time) => Date.now() - time < CODE_WINDOW_MS).length >= CODE_FAILS

  const missedCode = (address: string) => {
    const at = Date.now()
    const recent = (wrongCodes.get(address) ?? []).filter((time) => at - time < CODE_WINDOW_MS)

    wrongCodes.set(address, [...recent, at])
  }

  const send = (socket: WebSocket, message: object) => socket.send(JSON.stringify(message))

  const refuse = (socket: WebSocket, reason: string) => {
    console.error(`Session refused: ${reason}`)
    send(socket, { type: 'error', reason })
    socket.close()
  }

  const newCode = () => {
    let code: string

    do {
      code = Array.from({ length: 5 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('')
    } while (rooms.has(code) || store.loadRoom(code) !== null)

    return code
  }

  const save = (code: string, { nextId, seats, run, checkpoint }: Room) => store.saveRoom(code, JSON.stringify({ nextId, seats, run, checkpoint }))

  const revive = (code: string) => {
    const data = store.loadRoom(code)

    if (data === null) return undefined

    const saved = JSON.parse(data) as SavedRoom
    const room: Room = { ...saved, players: new Map(), skins: new Map(), members: new Map(), host: 0 }
    rooms.set(code, room)
    return room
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

  const enter = (socket: WebSocket, text: string, skins: Record<string, string>, address: string, member: RoomMember | null) => {
    const hello = parseHello(text)

    if (!hello) return void refuse(socket, 'Malformed message')
    // A join is a guess at a code: past the burst, the address has had its tries.
    if (hello.type !== 'host' && codeBlocked(address)) return void refuse(socket, 'Too many attempts')

    const code = hello.type === 'host' ? newCode() : hello.code.toUpperCase()

    if (hello.type === 'host') {
      rooms.set(code, {
        players: new Map(),
        skins: new Map(),
        members: new Map(),
        host: 0,
        nextId: 0,
        seats: {},
        run: null,
        checkpoint: null,
      })
    }

    const room = rooms.get(code) ?? revive(code)

    if (!room) {
      missedCode(address)
      return void refuse(socket, 'Unknown code')
    }
    if (room.players.size >= MAX_PLAYERS) {
      return void refuse(socket, 'Session is full')
    }

    const id = seatOf(room, hello.player)
    const host = room.players.size === 0
    if (host) room.host = id
    send(socket, { type: 'welcome', code, id, host, underway: room.checkpoint !== null, checkpoint: host ? room.checkpoint : undefined })

    for (const [other, peer] of room.players) {
      send(socket, { type: 'peer-joined', id: other })
      send(peer, { type: 'peer-joined', id })
      send(socket, { type: 'peer-skins', id: other, skins: room.skins.get(other) })
    }

    room.players.set(id, socket)
    room.skins.set(id, skins)
    room.members.set(id, member)

    for (const peer of room.players.values()) {
      send(peer, { type: 'peer-skins', id, skins })
    }
    // A run already under way: the newcomer goes straight into it.
    if (room.run) send(socket, { type: 'start-run', ...room.run })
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

    room.skins.delete(id)
    room.members.delete(id)

    for (const peer of room.players.values()) {
      send(peer, { type: 'peer-left', id })
    }

    if (room.players.size === 0) {
      rooms.delete(code)
      // A lobby that never started has nothing to come back to.
      if (room.run === null && room.checkpoint === null) {
        store.removeRoom(code)
        hooks.closed?.(code)
      }
      // The week it is kept starts now.
      else save(code, room)

      return
    }

    hooks.players?.(
      code,
      [...room.members.values()].filter((member): member is RoomMember => member !== null),
    )

    if (id !== room.host) return

    const present = [...room.players.keys()]
    room.host = Math.min(...present)
    send(room.players.get(room.host)!, { type: 'promoted', present, checkpoint: room.checkpoint })
  }

  const forward = (code: string, room: Room, id: number, text: string, chatTimes: number[]) => {
    const message = parsePlayerMessage(text)
    const reject = () => console.error(`Message from player ${id} rejected`)

    if (!message) return reject()
    if (message.type !== 'checkpoint' && text.length > MAX_MESSAGE_BYTES) {
      return reject()
    }
    if (message.type === 'chat') {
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
    if (message.type === 'signal') {
      for (const [other, peer] of room.players) {
        if (other === id) continue
        if (message.to !== undefined && other !== message.to) continue

        send(peer, { type: 'signal', from: id, data: message.data })
      }

      return
    }
    // Only a player sends inputs, and the host sends everything else.
    if ((message.type === 'input') === (id === room.host)) return reject()
    if (message.type === 'input') {
      send(room.players.get(room.host)!, { ...message, from: id })
      return
    }
    if (message.type === 'checkpoint') {
      room.checkpoint = message.data

      if (message.data === null) {
        room.run = null
        store.removeRoom(code)
        hooks.closed?.(code)
      } else save(code, room)

      return
    }

    if (message.type === 'start-run') {
      const { seed, difficulty } = message
      room.run = { seed, difficulty }
      room.checkpoint = null
      // Saved at once: a server that dies before the first checkpoint, two
      // seconds later, leaves the squad a room to come back to.
      save(code, room)
    }

    for (const [other, peer] of room.players) {
      if (message.type === 'start-run' || other !== room.host) {
        send(peer, message)
      }
    }
  }

  sockets.on('connection', (socket: WebSocket, request: IncomingMessage) => {
    const skins = skinsOf(request)
    const member = hooks.playerOf?.(request) ?? null
    let seat:
      | {
          code: string
          room: Room
          id: number
        }
      | undefined
    const chatTimes: number[] = []
    // An oversized or broken frame closes the socket; `close` cleans up.
    socket.on('error', (error) => console.error('Session socket', error))
    socket.on('message', (data) => {
      if (seat) forward(seat.code, seat.room, seat.id, String(data), chatTimes)
      else seat = enter(socket, String(data), skins, request.socket.remoteAddress ?? '', member)
    })
    socket.on('close', () => {
      if (seat) leave(seat.code, seat.room, seat.id)
    })
  })

  server.on('upgrade', (request, socket, head) => {
    // Other upgrades, such as Vite's reload socket, are left alone.
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')

    if (pathname !== SESSION_ENDPOINT) return
    if (!allows(request)) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n')
      return
    }

    sockets.handleUpgrade(request, socket, head, (client) => sockets.emit('connection', client, request))
  })

  /** Reserves a room nobody is in: the first player to join it hosts it. */
  const reserve = () => {
    const code = newCode()

    store.saveRoom(
      code,
      JSON.stringify({
        nextId: 0,
        seats: {},
        run: null,
        checkpoint: null,
      }),
    )
    return code
  }

  return {
    /** Sessions currently open. */
    get size() {
      return rooms.size
    },
    reserve,
  }
}
