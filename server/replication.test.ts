import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it, vi } from 'vitest'
import { SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import { replicationClient, replicationHost } from '../src/game/net/replication.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
import { emptyState } from '../src/game/net/world-delta.ts'
import { attachSessionRelay } from './session-relay.ts'

describe('replication through the relay', () => {
  it('mirrors the host, late joiners included', async () => {
    const server = createServer()
    attachSessionRelay(server)
    await new Promise<void>((resolve) => server.listen(0, resolve))
    const { port } = server.address() as AddressInfo
    const url = `ws://localhost:${port}${SESSION_ENDPOINT}`
    const sessions = [0, 1, 2].map(() => new SocketSession(url))

    const [hostSession, early, late] = sessions
    const code = await hostSession.host()

    const inputs = new Map<number, unknown>()
    const host = replicationHost(
      hostSession,
      (from, data) => inputs.set(from, data),
      (id) => inputs.delete(id),
    )
    const shots = vi.fn()
    await early.join(code)
    const first = replicationClient(early, shots)

    const state = {
      ...emptyState(),
      enemies: {
        1: { hp: 10 },
      },
    }
    host.publish(state, ['shot'])
    await vi.waitFor(() => expect(first.state).toEqual(state))
    expect(shots).toHaveBeenCalledOnce()

    const second = replicationClient(late)
    await late.join(code)
    const hurt = {
      ...state,
      enemies: {
        1: { hp: 4 },
      },
    }
    // The host hears of the newcomer before its input.
    second.sendInput('ready')
    await vi.waitFor(() => expect(inputs.get(2)).toBe('ready'))
    host.publish(hurt)
    await vi.waitFor(() => {
      expect(first.state).toEqual(hurt)
      expect(second.state).toEqual(hurt)
    })

    late.leave()
    await vi.waitFor(() => expect(inputs.size).toBe(0))
    sessions.forEach((session) => session.leave())
    server.close()
  })
})
