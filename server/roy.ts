/*
 * The player's ROY (https://roy.leroyaume.fun/openapi.json).
 * `GET /api/roy/wallet` reads the balance, `POST /api/roy/purchases` pays a
 * station to the bank, `POST /api/roy/rewards` pays a cleared wave out of it.
 * The key stays here, only the signed-in member is debited or credited, and
 * this server decides every amount: it counts the waves of each run itself,
 * one new wave at a time, so a wave claimed out of thin air is neither paid
 * nor priced. Payouts are spaced, capped per member and capped against the
 * bank. The caps and the counted waves live in the store, not in memory: a
 * restart must not reset them.
 */
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { purchasePrice, waveReward } from '../src/game/data/pricing.ts'
import { WAVES } from '../src/game/data/waves.ts'
import type { PaymentResult } from '../src/shared/types/wallet.ts'
import type { createDiscordAuth } from './discord-auth.ts'
import type { GameStore } from './game-store.ts'
import { readBody } from './games-api.ts'

const DEFAULT_URL = 'https://roy.leroyaume.fun'
/** The two addresses of the ROY API: the dev one goes with the dev keys. */
const API_URLS: Readonly<Record<string, string>> = { roy: 'https://roy.leroyaume.fun', 'dev-roy': 'https://dev-roy.leroyaume.fun' }
const TIMEOUT_MS = 8000
/** ROY one player can win in the game per UTC day. */
const DAILY_REWARD = 3000
/** Share of the bank all the players together can win per UTC day. */
const BANK_SHARE = 0.02
/** A wave and the break after it take longer than this. */
const REWARD_SPACING_MS = 60_000
/** ROY requests one member may make within the window. */
const WINDOW_MS = 10_000
const WALLET_BURST = 10
const ACTION_BURST = 20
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
export function royConfig(env: Record<string, string | undefined>, signInConfigured: boolean): RoyConfig | null {
  if (!env.ROY_API_KEY) return null
  // Nobody to debit without knowing who plays.
  if (!signInConfigured) throw new Error('ROY_API_KEY needs Discord sign-in')

  const given = env.ROY_API_BASE_URL
  const url = (API_URLS[given ?? ''] ?? given ?? DEFAULT_URL).replace(/\/+$/, '')
  const dailyReward = Number(env.ROY_DAILY_REWARD ?? DAILY_REWARD)
  const bankShare = Number(env.ROY_BANK_SHARE ?? BANK_SHARE)
  // A cap nobody can read is no cap: broken settings must stop the server,
  // and the key must not travel in clear to another address.
  if (!/^https:\/\//.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) {
    throw new Error('ROY_API_BASE_URL must be roy, dev-roy, an https address, or a local test address')
  }
  if (!Number.isInteger(dailyReward) || dailyReward < 0) throw new Error('ROY_DAILY_REWARD must be a whole number of ROY')
  if (!Number.isFinite(bankShare) || bankShare <= 0 || bankShare > 1) throw new Error('ROY_BANK_SHARE must be between 0 and 1')

  return { apiKey: env.ROY_API_KEY, url, dailyReward, bankShare }
}

/** The calls to the ROY API, the key with them. */
export function createRoyBank(send: typeof fetch = fetch) {
  const call = ({ apiKey, url }: RoyConfig, path: string, body?: object) =>
    send(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, ...(body && { 'Content-Type': 'application/json' }) },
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
  ): Promise<{
    result: PaymentResult
    balance: number | null
  }> {
    // The same id is sent again: the API applies it once.
    const payment = { transactionID, discordID: discordId, amount, reason }
    const attempt = () => call(settings, '/bank/payments', payment)
    let response = await attempt().catch(() => null)
    if (!response || response.status >= 500) response = await attempt()
    if (response.status === 404) {
      return { result: 'unknown-player', balance: null }
    }
    if (!response.ok && response.status !== 422) {
      throw new Error(`Payment ${payment.transactionID} refused: ${response.status}`)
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
  store: GameStore,
  { fetch: send = fetch, now = Date.now } = {},
) {
  /** The UTC day of `now`: the key of the daily caps. */
  const utcDay = () => new Date(now()).toISOString().slice(0, 10)
  /** Members with a reward under way: one payout at a time. */
  const paying = new Set<string>()
  /** Calls of each member within the window. */
  const hits = new Map<string, number[]>()

  /** True past the burst: the member is calling too fast. */
  const tooMany = (discordId: string, burst: number) => {
    const at = now()
    const recent = (hits.get(discordId) ?? []).filter((time) => at - time < WINDOW_MS)

    if (recent.length >= burst) return true

    recent.push(at)
    hits.set(discordId, recent)
    return false
  }

  /**
   * Moves the member's run to `declared`. A run may resume anywhere it has
   * already been, but climbs one wave at a time and no faster than the waves
   * can really follow one another: a wave nobody reached is ignored.
   */
  const track = (discordId: string, declared: unknown) => {
    if (!Number.isInteger(declared) || Number(declared) < 1) return

    const run = store.royRun(discordId)
    const best = run?.reached ?? 0
    const target = Math.min(Number(declared), best + 1, WAVES.total)

    if (target <= best) {
      if (run?.tracked !== target) store.royTrackRun(discordId, target, best, run?.advancedAt ?? 0)
      return
    }

    const last = run?.advancedAt ?? 0

    if (last && now() - last < REWARD_SPACING_MS) return

    store.royTrackRun(discordId, target, target, now())
  }

  const { call, balanceOf, pay } = createRoyBank(send)

  async function purchase(settings: RoyConfig, discordId: string, text: string | null) {
    let order: {
      item?: unknown
      wave?: unknown
      weapon?: {
        id: string
        rarity: number
      }
    }

    try {
      order = JSON.parse(text ?? '') ?? {}
    } catch {
      return null
    }

    const { item, wave, weapon } = order

    if (typeof item !== 'string') return null
    if (!Number.isInteger(wave) || Number(wave) < 1) return null

    track(discordId, wave)

    const run = store.royRun(discordId)

    if (run === null) return null
    // The wave of the server, not the one asked: a run cannot shop at the prices of another.
    const price = purchasePrice(item, run.tracked, weapon)

    if (price === null) return null
    // A purchase whose answer was lost is sent again with its transaction:
    // the member pays once. Anything else is a new one.
    const key = JSON.stringify([item, run.tracked, weapon ?? null])
    const open = store.royOrder(discordId)
    const transaction = open?.key === key ? open.transaction : randomUUID()

    store.royRememberOrder(discordId, key, transaction)
    const outcome = await pay(settings, discordId, price, `Pixel Siege : ${ITEM_NAMES[item]} (vague ${run.tracked})`, transaction)
    store.royForgetOrder(discordId)
    return outcome
  }

  async function reward(settings: RoyConfig, discordId: string, text: string | null) {
    let wave: unknown

    try {
      wave = (JSON.parse(text ?? '') as { wave?: unknown } | null)?.wave
    } catch {
      return null
    }

    if (!Number.isInteger(wave) || Number(wave) < 1) return null

    track(discordId, wave)

    const run = store.royRun(discordId)

    if (run === null) return null

    const amount = waveReward(run.tracked)
    const none = { amount: 0, balance: null }

    if (run.rewardedAt && now() - run.rewardedAt < REWARD_SPACING_MS) return none
    if (store.royEarned(utcDay(), discordId) + amount > settings.dailyReward) return none
    if (paying.has(discordId)) return none

    paying.add(discordId)

    try {
      const day = utcDay()
      let budget = store.royBudget(day)

      if (budget === null) {
        const bank = await call(settings, '/bank')

        if (!bank.ok) return none

        const { balance } = (await bank.json()) as { balance: number }
        budget = Number.isFinite(balance) ? Math.max(0, Math.floor(balance * settings.bankShare)) : 0
        store.roySpendBudget(day, budget)
      }

      if (amount > budget) return none
      // Counted before the payout: one that fails unanswered may have passed.
      store.roySpendBudget(day, budget - amount)
      store.royEarn(day, discordId, amount)
      store.royRewardedAt(discordId, now())
      const payout = { transactionID: randomUUID(), discordID: discordId, amount, reason: `Pixel Siege : vague ${run.tracked} passée` }
      const response = await call(settings, '/bank/payouts', payout)

      if (!response.ok) return none

      const { balance } = (await response.json()) as { balance?: number }
      return {
        amount,
        balance: balance ?? null,
      }
    } finally {
      paying.delete(discordId)
    }
  }

  const reply = (response: ServerResponse, status: number, body?: object) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(body && JSON.stringify(body))
  }

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const user = userOf(request)

    if (pathname === '/api/roy/wallet' && request.method === 'GET') {
      if (!config || !user) return reply(response, 200, { enabled: false })
      // Each read asks the bank: a member cannot rally it through this server.
      if (tooMany(user.id, WALLET_BURST)) return reply(response, 429)

      const balance = await balanceOf(config, user.id).catch(() => null)
      return reply(response, 200, { enabled: true, balance })
    }

    const actions = { '/api/roy/purchases': purchase, '/api/roy/rewards': reward }
    const action = actions[pathname as keyof typeof actions]

    if (!action || request.method !== 'POST') return reply(response, 404)
    if (!config || !user) return reply(response, 404)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers['content-type'] !== 'application/json') {
      return reply(response, 415)
    }
    if (tooMany(user.id, ACTION_BURST)) return reply(response, 429)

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
