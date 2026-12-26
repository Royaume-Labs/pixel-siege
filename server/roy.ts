/*
 * The player's ROY (https://royaume-games.camilledugas.me/api/docs).
 * `GET /api/roy/wallet` reads the balance, `POST /api/roy/purchases` pays a
 * machine to the bank. The key stays here, and only the signed-in member can
 * be debited, at a price this server decides.
 */
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { purchasePrice } from '../src/game/data/pricing.ts'
import { WAVES } from '../src/game/data/waves.ts'
import type { PaymentResult } from '../src/shared/types/wallet.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import { readBody } from './games-api.ts'

const DEFAULT_URL = 'https://royaume-games.camilledugas.me'
const TIMEOUT_MS = 8000
/** ROY one player can spend in the game per UTC day. */
const DAILY_LIMIT = 5000
const ITEM_NAMES: Readonly<Record<string, string>> = {
  weapon: 'arme',
  upgrade: 'amélioration',
  grenade: 'grenade',
  medkit: 'kit de soin',
}

export interface RoyConfig {
  apiKey: string
  /** Without a trailing slash. */
  url: string
  dailyLimit: number
}

/** @returns `null` when ROY is not set up: machines take fictive ROY. */
export function royConfig(
  env: Record<string, string | undefined>,
  signInConfigured: boolean,
): RoyConfig | null {
  if (!env.ROY_API_KEY) return null
  // Nobody to debit without knowing who plays.
  if (!signInConfigured) throw new Error('ROY_API_KEY needs Discord sign-in')
  const url = (env.ROY_API_URL || DEFAULT_URL).replace(/\/+$/, '')
  const dailyLimit = Number(env.ROY_DAILY_LIMIT) || DAILY_LIMIT
  return { apiKey: env.ROY_API_KEY, url, dailyLimit }
}

export function createRoyApi(
  config: RoyConfig | null,
  userOf: ReturnType<typeof createDiscordAuth>['userOf'],
  { fetch: send = fetch, now = Date.now } = {},
) {
  // ponytail: counted in memory, a restart forgets the day.
  const spent = new Map<string, number>()
  let day = ''

  /** Count `amount` against the limit of today, unless it goes past it. */
  const reserve = (discordId: string, amount: number, limit: number) => {
    const today = new Date(now()).toISOString().slice(0, 10)
    if (today !== day) spent.clear()
    day = today
    const total = (spent.get(discordId) ?? 0) + amount
    if (total > limit) return false
    spent.set(discordId, total)
    return true
  }

  const call = ({ apiKey, url }: RoyConfig, path: string, body?: object) =>
    send(url + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

  async function balanceOf(settings: RoyConfig, discordId: string) {
    const response = await call(settings, `/api/players/${discordId}`)
    if (!response.ok) return null
    return ((await response.json()) as { balance: number }).balance
  }

  async function pay(
    settings: RoyConfig,
    discordId: string,
    amount: number,
    reason: string,
  ): Promise<{ result: PaymentResult; balance: number | null }> {
    // The same id is sent again: the API applies it once.
    const payment = {
      transactionID: randomUUID(),
      discordID: discordId,
      amount,
      reason,
    }
    const attempt = () => call(settings, '/api/bank/payments', payment)
    let response = await attempt().catch(() => null)
    if (!response || response.status >= 500) response = await attempt()
    if (response.status === 404) {
      return { result: 'unknown-player', balance: null }
    }
    if (!response.ok && response.status !== 422) {
      throw new Error(
        `Payment ${payment.transactionID} refused: ${response.status}`,
      )
    }
    const { balance } = (await response.json()) as { balance?: number }
    return {
      result: response.ok ? 'paid' : 'insufficient',
      balance: balance ?? (await balanceOf(settings, discordId)),
    }
  }

  async function purchase(
    settings: RoyConfig,
    discordId: string,
    text: string | null,
  ) {
    let order: {
      item?: unknown
      wave?: unknown
      weapon?: { id: string; rarity: number }
    }
    try {
      order = JSON.parse(text ?? '') ?? {}
    } catch {
      return null
    }
    const { item, wave, weapon } = order
    if (typeof item !== 'string') return null
    if (!Number.isInteger(wave) || Number(wave) < 0) return null
    const price = purchasePrice(
      item,
      Math.min(Number(wave), WAVES.total),
      weapon,
    )
    if (price === null) return null
    if (!reserve(discordId, price, settings.dailyLimit)) {
      return { result: 'limit', balance: null }
    }
    // A payment that fails without an answer stays counted: it may have passed.
    const outcome = await pay(
      settings,
      discordId,
      price,
      `Pixel Siege : ${ITEM_NAMES[item]} (vague ${wave})`,
    )
    if (outcome.result !== 'paid') {
      spent.set(discordId, spent.get(discordId)! - price)
    }
    return outcome
  }

  const reply = (response: ServerResponse, status: number, body?: object) => {
    response
      .writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      .end(body && JSON.stringify(body))
  }

  async function answer(
    request: IncomingMessage,
    response: ServerResponse,
    pathname: string,
  ) {
    const user = userOf(request)
    if (pathname === '/api/roy/wallet' && request.method === 'GET') {
      if (!config || !user) return reply(response, 200, { enabled: false })
      const balance = await balanceOf(config, user.id).catch(() => null)
      return reply(response, 200, { enabled: true, balance })
    }
    if (pathname !== '/api/roy/purchases' || request.method !== 'POST') {
      return reply(response, 404)
    }
    if (!config || !user) return reply(response, 404)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') {
      return reply(response, 415)
    }
    const outcome = await purchase(config, user.id, await readBody(request))
    return outcome ? reply(response, 200, outcome) : reply(response, 400)
  }

  /** @returns False when the request is not about ROY. */
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    if (!pathname.startsWith('/api/roy/')) return false
    answer(request, response, pathname).catch((error: unknown) => {
      console.error('ROY request failed', error)
      reply(response, 502)
    })
    return true
  }
}
