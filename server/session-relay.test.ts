import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import WebSocket from 'ws'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAX_PLAYERS, SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import type { SessionMessage } from '../src/game/net/session.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
import { openGameStore } from './game-store.ts'
import { attachSessionRelay } from './session-relay.ts'

const server = createServer()
const relay = attachSessionRelay(server)
let url = ''

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  url = `ws://localhost:${port}${SESSION_ENDPOINT}`
})

afterAll(() => {
  vi.restoreAllMocks()
  server.close()
})

function player(key?: string) {
  const session = new SocketSession(url, key)
  const inbox: SessionMessage[] = []
  session.receive((message) => inbox.push(message))
  return { session, inbox }
}

const eventually = (check: () => void) => vi.waitFor(check)

describe('session relay', () => {
  it('relays between host and player, and cleans up', async () => {
    const host = player()
    const guest = player()
    const code = await host.session.host()
    await guest.session.join(code.toLowerCase())
    await eventually(() => expect(host.inbox).toEqual([{ type: 'peer-joined', id: 1 }]))

    const start = { type: 'start-run', seed: 'A', difficulty: 'normal' } as const
    host.session.send(start)
    guest.session.send(start) // Only the host may: rejected.
    guest.session.send({ type: 'input', data: 'jump' })
    host.session.send({ type: 'snapshot', data: 1 })
    await eventually(() => {
      expect(host.inbox.slice(1)).toEqual(expect.arrayContaining([start, { type: 'input', data: 'jump', from: 1 }]))
      expect(host.inbox).toHaveLength(3)
      expect(guest.inbox.slice(1)).toEqual([start, { type: 'snapshot', data: 1 }])
    })

    guest.session.leave()
    await eventually(() => expect(host.inbox.at(-1)).toEqual({ type: 'peer-left', id: 1 }))
    host.session.leave()
    await eventually(() => expect(relay.size).toBe(0))
  })

  it('hands the session over when the host leaves', async () => {
    const host = player()
    const guest = player()
    const code = await host.session.host()
    await guest.session.join(code)
    host.session.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.session.send({
      type: 'checkpoint',
      data: { wave: 3 },
    })
    await eventually(() => expect(guest.inbox).toHaveLength(2))
    host.session.leave()
    await eventually(() =>
      expect(guest.inbox.at(-1)).toEqual({
        type: 'promoted',
        present: [1],
      }),
    )
    expect(guest.session.isHost).toBe(true)
    expect(guest.session.takeCheckpoint()).toEqual({ wave: 3 })
    guest.session.leave()
    await eventually(() => expect(relay.size).toBe(0))
  })

  it('keeps a run everybody left, and gives each their seat back', async () => {
    const first = player('a'.repeat(32))
    const second = player('b'.repeat(32))
    const code = await first.session.host()
    await second.session.join(code)
    first.session.send({ type: 'start-run', seed: 'A', difficulty: 'hard' })
    first.session.send({
      type: 'checkpoint',
      data: { wave: 7 },
    })
    first.session.leave()
    await eventually(() => expect(second.session.isHost).toBe(true))
    second.session.leave()
    await eventually(() => expect(relay.size).toBe(0))

    const back = player('b'.repeat(32))
    await back.session.join(code)
    expect([back.session.id, back.session.isHost]).toEqual([1, true])
    expect(back.session.takeCheckpoint()).toEqual({ wave: 7 })
    await eventually(() => expect(back.inbox).toEqual([{ type: 'start-run', seed: 'A', difficulty: 'hard' }]))
    const other = player('a'.repeat(32))
    await other.session.join(code)
    expect([other.session.id, other.session.isHost]).toEqual([0, false])
    expect(other.session.takeCheckpoint()).toBeUndefined()

    // A finished run is forgotten with its session.
    back.session.send({ type: 'checkpoint', data: null })
    other.session.leave()
    back.session.leave()
    await eventually(() => expect(relay.size).toBe(0))
    await expect(player().session.join(code)).rejects.toThrow('Unknown code')
  })

  it('refuses an unknown code and a full session', async () => {
    await expect(player().session.join('NOPE0')).rejects.toThrow('Unknown code')
    const players = Array.from({ length: MAX_PLAYERS }, player)
    const code = await players[0].session.host()

    for (const { session } of players.slice(1)) await session.join(code)

    await expect(player().session.join(code)).rejects.toThrow('full')
    players[0].session.leave()
  })

  it('passes chat to everyone and signals to the one they name', async () => {
    const [host, guest, other] = [
      player(),
      player(),
      player(),
    ]
    const code = await host.session.host()
    await guest.session.join(code)
    await other.session.join(code)
    const chats = (inbox: SessionMessage[]) => inbox.filter((message) => message.type === 'chat')
    const signals = (inbox: SessionMessage[]) => inbox.filter((message) => message.type === 'signal')

    guest.session.send({ type: 'signal', to: 2, data: 'one' })
    guest.session.send({ type: 'signal', data: 'all' })

    for (let line = 0; line < 8; line++) {
      guest.session.send({ type: 'chat', text: ` salut\n${line} ` })
    }

    host.session.send({ type: 'chat', text: 'fin' })

    await eventually(() => expect(chats(guest.inbox)).toHaveLength(6))
    // A burst is cut short, and lines are cleaned.
    expect(chats(host.inbox)).toHaveLength(6)
    expect(chats(other.inbox)[0]).toEqual({ type: 'chat', text: 'salut 0', from: 1 })
    expect(signals(host.inbox)).toEqual([{ type: 'signal', from: 1, data: 'all' }])
    expect(signals(other.inbox)).toHaveLength(2)
    expect(signals(guest.inbox)).toEqual([])
    host.session.leave()
  })

  it('refuses a malformed first message', async () => {
    const socket = new WebSocket(url)
    const reply = new Promise<string>((resolve) => socket.addEventListener('message', (event) => resolve(String(event.data))))
    socket.addEventListener('open', () => socket.send('not json'))
    expect(await reply).toContain('Malformed message')
  })

  it('stops a code guesser', async () => {
    // Room codes are short: a tenth wrong one in ten minutes closes the door.
    let reason = ''

    for (let attempt = 0; attempt < 12 && reason !== 'Too many attempts'; attempt++) {
      reason = await player()
        .session.join('ZZZZZ')
        .then(
          () => '',
          (error: Error) => error.message,
        )
    }

    expect(reason).toBe('Too many attempts')
  })

  it('pings a silent socket, and cuts off one that never answers', async () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval'],
    })
    const beating = createServer()

    attachSessionRelay(beating)
    await new Promise<void>((resolve) => beating.listen(0, resolve))
    const { port } = beating.address() as AddressInfo
    const answered = new WebSocket(`ws://localhost:${port}${SESSION_ENDPOINT}`)
    const mute = new WebSocket(`ws://localhost:${port}${SESSION_ENDPOINT}`)
    const opened = (socket: WebSocket) => new Promise<void>((resolve) => socket.on('open', resolve))
    await Promise.all([
      opened(answered),
      opened(mute),
    ])
    // A socket that died without closing: the pings are never answered.
    mute.pong = () => {}
    let pings = 0
    answered.on('ping', () => pings++)

    vi.advanceTimersByTime(30_000)
    await vi.waitFor(() => expect(pings).toBe(1))
    // The answer travels before the next ping is sent.
    await new Promise((resolve) => setTimeout(resolve, 200))

    vi.advanceTimersByTime(30_000)
    await vi.waitFor(() => expect(mute.readyState).toBe(WebSocket.CLOSED))
    expect(answered.readyState).toBe(WebSocket.OPEN)

    answered.terminate()
    beating.close()
    vi.useRealTimers()
  })
})

describe('a run the server lost', () => {
  it('is found again after a restart, before any checkpoint', async () => {
    const store = openGameStore(':memory:')
    const first = createServer()

    attachSessionRelay(first, undefined, store)
    await new Promise<void>((resolve) => first.listen(0, resolve))
    const { port } = first.address() as AddressInfo
    const host = new SocketSession(`ws://localhost:${port}${SESSION_ENDPOINT}`)
    const code = await host.host()
    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    // The server dies before the host sent its first checkpoint.
    await vi.waitFor(async () => expect(await store.loadRoom(code)).not.toBeNull())
    host.leave()
    first.close()

    const second = createServer()

    attachSessionRelay(second, undefined, store)
    await new Promise<void>((resolve) => second.listen(0, resolve))
    const other = second.address() as AddressInfo
    const back = new SocketSession(`ws://localhost:${other.port}${SESSION_ENDPOINT}`)
    const inbox: SessionMessage[] = []

    back.receive((message) => inbox.push(message))
    await back.join(code)
    expect(back.isHost).toBe(true)
    // No checkpoint yet: the run starts over, but the room is there.
    expect(back.takeCheckpoint()).toBeUndefined()
    await eventually(() => expect(inbox).toContainEqual({ type: 'start-run', seed: 'A', difficulty: 'normal' }))
    back.leave()
    second.close()
    await store.close()
  })
})

describe('a store that answers late', () => {
  /** A store that takes its time to read a room. */
  function slow() {
    const saved = new Map<string, string>()
    const loadRoom = vi.fn(async (code: string) => {
      await new Promise((resolve) => setTimeout(resolve, 40))
      return saved.get(code) ?? null
    })

    return {
      store: {
        saveRoom: async (code: string, data: string) => void saved.set(code, data),
        loadRoom,
        removeRoom: async (code: string) => void saved.delete(code),
      },
      loadRoom,
    }
  }

  const opened = (address: string) => {
    const socket = new WebSocket(address)
    const inbox: {
      type: string
      [key: string]: unknown
    }[] = []

    socket.on('message', (data) => inbox.push(JSON.parse(String(data))))
    return new Promise<typeof socket>((resolve) => socket.on('open', () => resolve(socket))).then((ready) => ({ socket: ready, inbox }))
  }

  it('gives one seat to a socket whose next messages come before the answer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const late = createServer()
    const { store, loadRoom } = slow()
    const relay = attachSessionRelay(late, undefined, store)

    await new Promise<void>((resolve) => late.listen(0, resolve))
    const { port } = late.address() as AddressInfo
    const { socket, inbox } = await opened(`ws://localhost:${port}${SESSION_ENDPOINT}`)

    // A second hello before the first is answered: it is refused as that of a seated player.
    socket.send(JSON.stringify({ type: 'host' }))
    socket.send(JSON.stringify({ type: 'host' }))
    await vi.waitFor(() => expect(inbox.some((message) => message.type === 'welcome')).toBe(true))
    await new Promise((resolve) => setTimeout(resolve, 100))

    const welcomes = inbox.filter((message) => message.type === 'welcome')

    expect(welcomes).toHaveLength(1)
    expect(welcomes[0]).toMatchObject({ host: true })
    expect(loadRoom).toHaveBeenCalledTimes(1)
    expect(relay.size).toBe(1)

    socket.close()
    late.close()
  })

  it('never gives two hosts the same code', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const late = createServer()
    const relay = attachSessionRelay(late, undefined, slow().store)

    await new Promise<void>((resolve) => late.listen(0, resolve))
    const { port } = late.address() as AddressInfo
    const address = `ws://localhost:${port}${SESSION_ENDPOINT}`
    const hosts = await Promise.all([
      opened(address),
      opened(address),
    ])

    for (const { socket } of hosts) socket.send(JSON.stringify({ type: 'host' }))

    await vi.waitFor(() => expect(hosts.flatMap(({ inbox }) => inbox).filter((message) => message.type === 'welcome')).toHaveLength(2))

    const codes = hosts.map(({ inbox }) => inbox.find((message) => message.type === 'welcome')!.code)

    expect(new Set(codes).size).toBe(2)
    expect(relay.size).toBe(2)

    for (const { socket } of hosts) socket.close()

    late.close()
  })
})

describe('what the relay says about rooms', () => {
  it('tells the members of a room, and when it is gone for good', async () => {
    const gaël = { id: '42', name: 'Gaël', avatarUrl: 'https://cdn.example/g.png?size=32' }
    const said: {
      code: string
      members: (typeof gaël)[]
    }[] = []
    const gone: string[] = []
    const guarded = createServer()

    attachSessionRelay(guarded, undefined, undefined, undefined, {
      playerOf: () => gaël,
      players: (code, members) => said.push({ code, members }),
      closed: (code) => gone.push(code),
    })
    await new Promise<void>((resolve) => guarded.listen(0, resolve))
    const { port } = guarded.address() as AddressInfo
    const address = `ws://localhost:${port}${SESSION_ENDPOINT}`
    const host = new SocketSession(address)
    const guest = new SocketSession(address)
    const code = await host.host()

    await guest.join(code)
    await eventually(() =>
      expect(said.at(-1)).toEqual({
        code,
        members: [gaël, gaël],
      }),
    )

    guest.leave()
    await eventually(() =>
      expect(said.at(-1)).toEqual({
        code,
        members: [gaël],
      }),
    )

    host.leave()
    await eventually(() => expect(gone).toEqual([code]))
    guarded.close()
  })

  it('reserves a room the first player to join hosts', async () => {
    const guarded = createServer()
    const relay = attachSessionRelay(guarded)

    await new Promise<void>((resolve) => guarded.listen(0, resolve))
    const { port } = guarded.address() as AddressInfo
    const player = new SocketSession(`ws://localhost:${port}${SESSION_ENDPOINT}`)
    const code = await relay.reserve()

    await player.join(code)
    expect(player.isHost).toBe(true)
    player.leave()
    guarded.close()
  })
})

describe('public games', () => {
  const opened = (store = openGameStore(':memory:')) => {
    const served = createServer()
    const relay = attachSessionRelay(served, undefined, store)

    return {
      served,
      relay,
      store,
      listen: () =>
        new Promise<string>((resolve) => served.listen(0, () => resolve(`ws://localhost:${(served.address() as AddressInfo).port}${SESSION_ENDPOINT}`))),
    }
  }
  const checkpoint = (wave: number) =>
    ({
      type: 'checkpoint',
      data: {
        progression: { wave },
      },
    }) as const

  it('lists the public ones alone, with their players, their wave and whether a run is under way', async () => {
    const { served, relay, listen, store } = opened()
    const address = await listen()

    const host = new SocketSession(address)
    const code = await host.host(true)

    await new SocketSession(address).join(await new SocketSession(address).host())
    const guest = new SocketSession(address)

    await guest.join(code)
    expect(relay.list()).toEqual([{ code, players: 2, wave: 0, underway: false }])

    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.send(checkpoint(4))
    await eventually(() => expect(relay.list()).toEqual([{ code, players: 2, wave: 4, underway: true }]))

    guest.leave()
    await eventually(() => expect(relay.list()).toEqual([{ code, players: 1, wave: 4, underway: true }]))
    host.leave()
    served.close()
    await store.close()
  })

  it('keeps an empty public game listed and open, across a restart', async () => {
    const store = openGameStore(':memory:')
    const first = opened(store)
    const host = new SocketSession(await first.listen())
    const code = await host.host(true)

    // A lobby nobody sits in any more is still a game to join.
    host.leave()
    await eventually(() => expect(first.relay.list()).toEqual([{ code, players: 0, wave: 0, underway: false }]))
    expect(await store.loadRoom(code)).toContain('"public":true')
    first.served.close()

    const second = opened(store)
    const again = await second.listen()

    await eventually(() => expect(second.relay.list()).toEqual([{ code, players: 0, wave: 0, underway: false }]))

    // The game stays public, whoever hosts it now.
    const back = new SocketSession(again)
    await back.join(code)
    expect(back.isHost).toBe(true)
    expect(second.relay.list()).toEqual([{ code, players: 1, wave: 0, underway: false }])

    back.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    back.leave()
    await eventually(() => expect(second.relay.list()).toEqual([{ code, players: 0, wave: 0, underway: true }]))
    second.served.close()
    await store.close()
  })

  it('never lists a private one', async () => {
    const store = openGameStore(':memory:')
    const first = opened(store)
    const address = await first.listen()

    const host = new SocketSession(address)
    const code = await host.host()

    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.send(checkpoint(2))
    const guest = new SocketSession(address)

    await guest.join(code)
    expect(first.relay.list()).toEqual([])
    host.leave()
    guest.leave()
    await vi.waitFor(async () => expect(await store.loadRoom(code)).toContain('"public":false'))
    first.served.close()

    const second = opened(store)
    await second.listen()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(second.relay.list()).toEqual([])
    second.served.close()
    await store.close()
  })
})

describe('skins of a session', () => {
  it('shows what the server read, never what a player claims', async () => {
    const guarded = createServer()
    let joined = 0
    attachSessionRelay(guarded, undefined, undefined, () => ({ rifle: joined++ ? 'camo' : 'royal' }))
    await new Promise<void>((resolve) => guarded.listen(0, resolve))
    const { port } = guarded.address() as AddressInfo
    const address = `ws://localhost:${port}${SESSION_ENDPOINT}`
    const host = new SocketSession(address)
    const guest = new SocketSession(address)
    await guest.join(await host.host())
    await eventually(() => {
      expect(host.skinsOf(1)).toEqual({ rifle: 'camo' })
      expect(guest.skinsOf(0)).toEqual({ rifle: 'royal' })
    })
    guest.send({
      type: 'peer-skins',
      id: 0,
      skins: {},
    } as never)
    host.send({ type: 'chat', text: 'after' })
    await new Promise<void>((resolve) => {
      guest.receive((message) => message.type === 'chat' && resolve())
    })
    expect(host.skinsOf(0)).toEqual({ rifle: 'royal' })
    host.leave()
    guest.leave()
    guarded.close()
  })
})
