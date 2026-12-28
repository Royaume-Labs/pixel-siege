import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAX_PLAYERS, SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import type { SessionMessage } from '../src/game/net/session.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
import type { ListedRoom } from '../src/shared/types/room.ts'
import type { GameStore } from './game-store.ts'
import { attachSessionRelay } from './session-relay.ts'
import { handleSessionList } from './session-list.ts'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'

/** A server answering the list over HTTP, and holding the sessions of its players. */
const server = createServer((request, response) => {
  if (!handleSessionList(relay, request, response)) response.writeHead(404).end()
})
const relay = attachSessionRelay(server)
let url = ''
let at = ''

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  url = `ws://localhost:${port}${SESSION_ENDPOINT}`
  at = `http://127.0.0.1:${port}`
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

describe('the list of the games over HTTP', () => {
  it('answers the list to the browser asking, its own games marked, and nothing else over that address', async () => {
    const mine = 'c'.repeat(32)
    const host = player(mine)
    const code = await host.session.host(true)

    try {
      const list = await fetch(`${at}/api/sessions?player=${mine}`)
      expect(list.status).toBe(200)
      expect(list.headers.get('cache-control')).toBe('no-store')
      const { rooms } = (await list.json()) as { rooms: ListedRoom[] }
      expect(rooms.find((room) => room.code === code)).toMatchObject({ id: code, mine: true, open: true, players: 1, max: MAX_PLAYERS })

      // Another browser sees the same game, as one to join.
      const anyone = (await (await fetch(`${at}/api/sessions`)).json()) as { rooms: ListedRoom[] }
      expect(anyone.rooms.find((room) => room.code === code)?.mine).toBe(false)

      expect((await fetch(`${at}/api/sessions`, { method: 'POST' })).status).toBe(405)
      expect((await fetch(`${at}/api/other`)).status).toBe(404)
    } finally {
      host.session.leave()
      await eventually(() => expect(relay.size).toBe(0))
    }
  })
})

/** The games kept by the store, across the sittings of their players. */
const testing = testStore('session-list')

describe.skipIf(!TEST_DATABASE_URL)('the list of the games', () => {
  /** A relay on `given`, or on a store opened for it: what a server finds at its start. */
  const opened = async (given?: GameStore) => {
    const store = given ?? (await testing.open())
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
  /** A public game waiting in its lobby, as the list tells it to whoever asks. */
  const lobby = (code: string, players: number) => ({
    id: code,
    code,
    mine: false,
    open: true,
    players,
    max: MAX_PLAYERS,
    wave: 0,
    underway: false,
    paused: false,
    since: null,
  })

  it('lists every game, public or private, with who plays, since when, and the code for its players alone', async () => {
    const { served, relay, listen } = await opened()

    const address = await listen()

    const host = new SocketSession(address, 'a'.repeat(32))
    const code = await host.host(true)

    const guest = new SocketSession(address, 'b'.repeat(32))

    await guest.join(code)
    expect(relay.list()).toEqual([lobby(code, 2)])

    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.send(checkpoint(4))
    await eventually(() =>
      expect(relay.list()).toEqual([
        { id: code, code, mine: false, open: true, players: 2, max: MAX_PLAYERS, wave: 4, underway: true, paused: false, since: expect.any(Number) },
      ]),
    )

    // To one who plays in it, the game is theirs: they come back, where another joins.
    expect(relay.list('b'.repeat(32))).toEqual([expect.objectContaining({ code, mine: true })])

    guest.leave()
    await eventually(() => expect(relay.list()[0]?.players).toBe(1))
    host.leave()
    served.close()
  })

  it('keeps an empty public game listed and open, across a restart, and its players known', async () => {
    const store = await testing.open()

    const first = await opened(store)

    const host = new SocketSession(await first.listen(), 'a'.repeat(32))
    const code = await host.host(true)

    // A lobby nobody sits in any more is still a game to join.
    host.leave()
    await eventually(() => expect(first.relay.list()).toEqual([lobby(code, 0)]))
    expect(await store.loadRoom(code)).toContain('"public":true')
    first.served.close()

    const second = await opened(store)

    const again = await second.listen()

    await eventually(() => expect(second.relay.list()).toEqual([lobby(code, 0)]))

    // The game stays public, whoever hosts it now, and stays theirs who opened it.
    const back = new SocketSession(again)
    await back.join(code)
    expect(back.isHost).toBe(true)
    expect(second.relay.list()).toEqual([{ ...lobby(code, 1) }])
    expect(second.relay.list('a'.repeat(32))).toEqual([expect.objectContaining({ code, mine: true })])

    back.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    back.leave()
    await eventually(() => expect(second.relay.list()).toEqual([expect.objectContaining({ code, players: 0, underway: true, since: expect.any(Number) })]))
    second.served.close()
    await store.close()
  })

  it('lists a private game to all, its code to those who played in it, across a restart', async () => {
    const store = await testing.open()

    const first = await opened(store)

    const address = await first.listen()

    const host = new SocketSession(address, 'a'.repeat(32))
    const code = await host.host()

    const guest = new SocketSession(address, 'b'.repeat(32))

    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.send(checkpoint(2))
    await guest.join(code)

    // Seen by all, named by something else than its code.
    const stranger = first.relay.list()[0]!
    expect(stranger).toMatchObject({
      code: null,
      mine: false,
      open: false,
      players: 2,
      max: MAX_PLAYERS,
      wave: 2,
      underway: true,
      paused: false,
      since: expect.any(Number),
    })
    expect(stranger.id).toMatch(/^[0-9a-f]{16}$/)
    expect(stranger.id).not.toBe(code)
    expect(first.relay.list()[0]!.id).toBe(stranger.id)
    expect(first.relay.list('b'.repeat(32))).toEqual([expect.objectContaining({ id: code, code, mine: true, open: false })])

    host.leave()
    guest.leave()
    await vi.waitFor(async () => expect(await store.loadRoom(code)).toContain('"public":false'))
    first.served.close()

    const second = await opened(store)
    await second.listen()
    await vi.waitFor(() => expect(second.relay.list()).toHaveLength(1))
    expect(second.relay.list()).toEqual([expect.objectContaining({ code: null, mine: false, players: 0, wave: 2, underway: true })])
    expect(second.relay.list('a'.repeat(32))).toEqual([expect.objectContaining({ code, mine: true })])
    second.served.close()
    await store.close()
  })

  it('says a game is paused once its host reports the whole squad in their menus', async () => {
    const { served, relay, listen } = await opened()

    const host = new SocketSession(await listen())
    const code = await host.host(true)

    host.send({ type: 'start-run', seed: 'A', difficulty: 'normal' })
    host.send({
      type: 'checkpoint',
      data: {
        progression: { wave: 5 },
        paused: true,
      },
    })
    await eventually(() => expect(relay.list()).toEqual([expect.objectContaining({ code, wave: 5, paused: true })]))

    host.send({
      type: 'checkpoint',
      data: {
        progression: { wave: 6 },
        paused: false,
      },
    })
    await eventually(() => expect(relay.list()).toEqual([expect.objectContaining({ code, wave: 6, paused: false })]))

    host.leave()
    served.close()
  })
})
