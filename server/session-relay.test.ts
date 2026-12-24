import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAX_PLAYERS, SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import type { SessionMessage } from '../src/game/net/session.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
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

function player() {
  const session = new SocketSession(url)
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
    await eventually(() =>
      expect(host.inbox).toEqual([{ type: 'peer-joined', id: 1 }]),
    )

    const start = {
      type: 'start-run',
      seed: 'A',
      difficulty: 'normal',
    } as const
    host.session.send(start)
    guest.session.send(start) // Only the host may: rejected.
    guest.session.send({ type: 'input', data: 'jump' })
    host.session.send({ type: 'snapshot', data: 1 })
    await eventually(() => {
      expect(host.inbox.slice(1)).toEqual(
        expect.arrayContaining([
          start,
          { type: 'input', data: 'jump', from: 1 },
        ]),
      )
      expect(host.inbox).toHaveLength(3)
      expect(guest.inbox.slice(1)).toEqual([
        start,
        { type: 'snapshot', data: 1 },
      ])
    })

    guest.session.leave()
    await eventually(() =>
      expect(host.inbox.at(-1)).toEqual({ type: 'peer-left', id: 1 }),
    )
    host.session.leave()
    await eventually(() => expect(relay.size).toBe(0))
  })

  it('ends the session with its host', async () => {
    const host = player()
    const guest = player()
    await guest.session.join(await host.session.host())
    host.session.leave()
    await eventually(() =>
      expect(guest.inbox.at(-1)).toEqual({ type: 'closed' }),
    )
    expect(guest.session.code).toBeNull()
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
    const [host, guest, other] = [player(), player(), player()]
    const code = await host.session.host()
    await guest.session.join(code)
    await other.session.join(code)
    const chats = (inbox: SessionMessage[]) =>
      inbox.filter((message) => message.type === 'chat')
    const signals = (inbox: SessionMessage[]) =>
      inbox.filter((message) => message.type === 'signal')

    guest.session.send({ type: 'signal', to: 2, data: 'one' })
    guest.session.send({ type: 'signal', data: 'all' })
    for (let line = 0; line < 8; line++) {
      guest.session.send({ type: 'chat', text: ` salut\n${line} ` })
    }
    host.session.send({ type: 'chat', text: 'fin' })

    await eventually(() => expect(chats(guest.inbox)).toHaveLength(6))
    // A burst is cut short, and lines are cleaned.
    expect(chats(host.inbox)).toHaveLength(6)
    expect(chats(other.inbox)[0]).toEqual({
      type: 'chat',
      text: 'salut 0',
      from: 1,
    })
    expect(signals(host.inbox)).toEqual([
      { type: 'signal', from: 1, data: 'all' },
    ])
    expect(signals(other.inbox)).toHaveLength(2)
    expect(signals(guest.inbox)).toEqual([])
    host.session.leave()
  })

  it('refuses a malformed first message', async () => {
    const socket = new WebSocket(url)
    const reply = new Promise<string>((resolve) =>
      socket.addEventListener('message', (event) =>
        resolve(String(event.data)),
      ),
    )
    socket.addEventListener('open', () => socket.send('not json'))
    expect(await reply).toContain('Malformed message')
  })
})
