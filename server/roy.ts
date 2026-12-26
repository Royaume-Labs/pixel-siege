/*
 * The player's ROY (https://roy.leroyaume.fun/openapi.json).
 * `GET /api/roy/wallet` reads the balance, `POST /api/roy/purchases` pays a
 * station to the bank, `POST /api/roy/rewards` pays a cleared wave out of it.
 * The key stays here, only the signed-in member is debited or credited, and
 * this server decides every amount. It cannot check that a wave was played,
 * so payouts are spaced, capped per member and capped against the bank.
 */
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { purchasePrice, waveReward } from '../src/game/data/pricing.ts'
import { WAVES } from '../src/game/data/waves.ts'
import type { PaymentResult } from '../src/shared/types/wallet.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import { readBody } from './games-api.ts'

const DEFAULT_URL = 'https://roy.leroyaume.fun'
const TIMEOUT_MS = 8000
/** ROY one player can win in the game per UTC day. */
const DAILY_REWARD = 3000
/** Share of the bank all the players together can win per UTC day. */
const BANK_SHARE = 0.02
/** A wave and the break after it take longer than this. */
const REWARD_SPACING_MS = 60_000
const ITEM_NAMES: Readonly<Record<string, string>> = {
  weapon: 'arme',
  upgrade: 'amélioration',
  forge: 'amélioration de rareté',
  armory: 'arme',
  reroll: 'nouveau choix d’armes',
  ammo: 'munitions',
  grenade: 'grenade',
  medkit: 'kit de soin',
  'tune-damage': 'amélioration des dégâts',
  'tune-accuracy': 'amélioration de la précision',
  'tune-magazine': 'amélioration du chargeur',
  'tune-rate': 'amélioration de la cadence',
  'tune-reload': 'amélioration du rechargement',
}

export interface RoyConfig {
  apiKey: string
  /** Without a trailing slash. */
  url: string
  dailyReward: number
  bankShare: number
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
  const dailyReward = Number(env.ROY_DAILY_REWARD ?? DAILY_REWARD)
  const bankShare = Number(env.ROY_BANK_SHARE ?? BANK_SHARE)
  return {
    apiKey: env.ROY_API_KEY,
    url,
    dailyReward,
    bankShare,
  }
}

/** The calls to the ROY API, the key with them. */
export function createRoyBank(send: typeof fetch = fetch) {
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
    const response = await call(settings, `/players/${discordId}`)
    if (!response.ok) return null
    return ((await response.json()) as { balance: number }).balance
  }

  async function pay(
    settings: RoyConfig,
    discordId: string,
    amount: number,
    reason: string,
    // Sent again after a lost answer, it is applied once.
    transactionID: string = randomUUID(),
  ): Promise<{ result: PaymentResult; balance: number | null }> {
    // The same id is sent again: the API applies it once.
    const payment = {
      transactionID,
      discordID: discordId,
      amount,
      reason,
    }
    const attempt = () => call(settings, '/bank/payments', payment)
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

  return { call, balanceOf, pay }
}

export function createRoyApi(
  config: RoyConfig | null,
  userOf: ReturnType<typeof createDiscordAuth>['userOf'],
  { fetch: send = fetch, now = Date.now } = {},
) {
  // ponytail: counted in memory, a restart forgets the day.
  const won = new Map<string, number>()
  const rewardedAt = new Map<string, number>()
  /** What the bank can still pay out today, `null` until it is read. */
  let budget: number | null = null
  let day = ''

  /** Forget what was counted on another day. */
  const turnDay = () => {
    const today = new Date(now()).toISOString().slice(0, 10)
    if (today === day) return
    day = today
    won.clear()
    budget = null
  }

  const { call, balanceOf, pay } = createRoyBank(send)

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
    // Spending has no limit: it all goes to the bank.
    return pay(
      settings,
      discordId,
      price,
      `Pixel Siege : ${ITEM_NAMES[item]} (vague ${wave})`,
    )
  }

  async function reward(
    settings: RoyConfig,
    discordId: string,
    text: string | null,
  ) {
    let wave: unknown
    try {
      wave = (JSON.parse(text ?? '') as { wave?: unknown } | null)?.wave
    } catch {
      return null
    }
    if (!Number.isInteger(wave) || Number(wave) < 1) return null
    if (Number(wave) > WAVES.total) return null
    const amount = waveReward(Number(wave))
    const none = { amount: 0, balance: null }
    turnDay()
    const last = rewardedAt.get(discordId)
    if (last !== undefined && now() - last < REWARD_SPACING_MS) return none
    if ((won.get(discordId) ?? 0) + amount > settings.dailyReward) return none
    if (budget === null) {
      const bank = await call(settings, '/bank')
      if (!bank.ok) return none
      const { balance } = (await bank.json()) as { balance: number }
      // Another reward may have read the bank meanwhile.
      budget ??= Math.floor(balance * settings.bankShare)
    }
    if (amount > budget) return none
    // Counted before the payout: one that fails unanswered may have passed.
    budget -= amount
    won.set(discordId, (won.get(discordId) ?? 0) + amount)
    rewardedAt.set(discordId, now())
    const payout = {
      transactionID: randomUUID(),
      discordID: discordId,
      amount,
      reason: `Pixel Siege : vague ${wave} passée`,
    }
    const response = await call(settings, '/bank/payouts', payout)
    if (!response.ok) return none
    const { balance } = (await response.json()) as { balance?: number }
    return { amount, balance: balance ?? null }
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
    const actions = {
      '/api/roy/purchases': purchase,
      '/api/roy/rewards': reward,
    }
    const action = actions[pathname as keyof typeof actions]
    if (!action || request.method !== 'POST') return reply(response, 404)
    if (!config || !user) return reply(response, 404)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') {
      return reply(response, 415)
    }
    const outcome = await action(config, user.id, await readBody(request))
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
