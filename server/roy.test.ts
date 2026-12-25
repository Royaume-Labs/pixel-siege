import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { createRoyApi, royConfig } from './roy.ts'

/** A fake ROY API: the real one is never called by tests. */
const royApi = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const config = royConfig({ ROY_API_KEY: 'roy_test' }, true)
const handle = createRoyApi(
  config,
  () => ({ id: '42', name: 'Gaël', avatarUrl: '' }),
  {
    fetch: royApi as unknown as typeof fetch,
  },
)

let server: Server
let url: string

beforeAll(async () => {
  server = createServer((request, response) => {
    if (!handle(request, response)) response.end('other')
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
})

beforeEach(() => {
  royApi.mockReset()
})

const buy = (order: object, type = 'application/json') =>
  fetch(`${url}/api/roy/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: JSON.stringify(order),
  })

const sent = (call: number) =>
  JSON.parse(String(royApi.mock.calls[call][1].body))

describe('ROY', () => {
  it('needs a key and sign-in', () => {
    expect(royConfig({}, true)).toBeNull()
    expect(() => royConfig({ ROY_API_KEY: 'k' }, false)).toThrow()
  })

  it('reads the balance of the member', async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 900 }))
    const wallet = await fetch(`${url}/api/roy/wallet`)
    expect(await wallet.json()).toEqual({ enabled: true, balance: 900 })
    expect(royApi.mock.calls[0][0]).toBe(
      'https://royaume-games.camilledugas.me/api/players/42',
    )
  })

  it('debits the member at the price of the wave, not the one asked', async () => {
    royApi.mockResolvedValueOnce(
      Response.json({ status: 'applied', balance: 550 }),
    )
    const response = await buy({
      item: 'weapon',
      wave: 3,
      weapon: { id: 'rifle', rarity: 0 },
      amount: 1,
    })
    expect(await response.json()).toEqual({ result: 'paid', balance: 550 })
    expect(sent(0)).toMatchObject({ discordID: '42', amount: 350 })
  })

  it('retries with the same transaction, applied once', async () => {
    royApi
      .mockRejectedValueOnce(new Error('cut'))
      .mockResolvedValueOnce(Response.json({ status: 'duplicate' }))
      .mockResolvedValueOnce(Response.json({ balance: 10 }))
    const response = await buy({ item: 'ammo', wave: 1 })
    expect(await response.json()).toEqual({ result: 'paid', balance: 10 })
    expect(sent(1).transactionID).toBe(sent(0).transactionID)
  })

  it.each([
    [422, 'insufficient'],
    [404, 'unknown-player'],
  ])('reports a %i as %s', async (status, result) => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 5 }, { status }))
    const response = await buy({ item: 'shield', wave: 1 })
    expect(await response.json()).toMatchObject({ result })
  })

  it('refuses what is not an order', async () => {
    expect((await buy({ item: 'toString', wave: 1 })).status).toBe(400)
    expect((await buy({ item: 'weapon', wave: 1.5 })).status).toBe(400)
    expect((await buy({ item: 'weapon', wave: 1 }, 'text/plain')).status).toBe(
      415,
    )
    expect(royApi).not.toHaveBeenCalled()
  })
})
