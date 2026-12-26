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
let day = 0
const handle = createRoyApi(
  config,
  () => ({ id: '42', name: 'Gaël', avatarUrl: '' }),
  {
    fetch: royApi as unknown as typeof fetch,
    now: () => day * 24 * 60 * 60 * 1000,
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
  day++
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
    expect(royApi.mock.calls[0][0]).toBe('https://roy.leroyaume.fun/players/42')
  })

  const rifle = { id: 'rifle', rarity: 0 }
  const order = (wave = 9, weapon = rifle) => ({ item: 'weapon', wave, weapon })
  const applied = () =>
    Response.json({ status: 'applied', balance: 550 }, { status: 200 })

  it('debits the member at its own price, not the one asked', async () => {
    royApi.mockResolvedValueOnce(applied())
    const response = await buy({ ...order(), amount: 1 })
    expect(await response.json()).toEqual({ result: 'paid', balance: 550 })
    expect(sent(0)).toMatchObject({ discordID: '42', amount: 200 })
  })

  it('retries with the same transaction, applied once', async () => {
    royApi
      .mockRejectedValueOnce(new Error('cut'))
      .mockResolvedValueOnce(Response.json({ status: 'duplicate' }))
      .mockResolvedValueOnce(Response.json({ balance: 10 }))
    const response = await buy(order())
    expect(await response.json()).toEqual({ result: 'paid', balance: 10 })
    expect(sent(1).transactionID).toBe(sent(0).transactionID)
  })

  it.each([
    [422, 'insufficient'],
    [404, 'unknown-player'],
  ])('reports a %i as %s', async (status, result) => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 5 }, { status }))
    const response = await buy(order())
    expect(await response.json()).toMatchObject({ result })
  })

  const win = (wave: number) =>
    fetch(`${url}/api/roy/rewards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wave, amount: 9999 }),
    }).then((response) => response.json())

  it('pays a cleared wave out of the bank, at its own amount', async () => {
    royApi
      .mockResolvedValueOnce(Response.json({ balance: 100_000 }))
      .mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(1)).toEqual({ amount: 100, balance: 700 })
    expect(royApi.mock.calls[1][0]).toBe(
      'https://roy.leroyaume.fun/bank/payouts',
    )
    expect(sent(1)).toMatchObject({ discordID: '42', amount: 100 })
    // Too soon for another wave.
    expect(await win(2)).toEqual({ amount: 0, balance: null })
    expect(royApi).toHaveBeenCalledTimes(2)
  })

  it('refuses what is not an order', async () => {
    expect((await buy({ item: 'shield', wave: 9 })).status).toBe(400)
    expect((await buy(order(8))).status).toBe(400)
    expect((await buy(order(9.5))).status).toBe(400)
    expect((await buy(order(), 'text/plain')).status).toBe(415)
    expect(royApi).not.toHaveBeenCalled()
  })
})
