/*
 * The player's ROY (https://roy.leroyaume.fun/openapi.json).
 * `GET /api/roy/wallet` reads the balance, `POST /api/roy/purchases` pays a
 * station to the bank and answers a signed receipt, `POST /api/roy/refunds`
 * pays a weapon back against that receipt, `POST /api/roy/rewards` pays a
 * cleared wave out of it, with the ROY the zombies of that wave dropped on
 * top of it.
 * The key stays here, only the signed-in member is debited or credited, and
 * this server decides every amount: it counts the waves of each run itself,
 * one new wave at a time, so a wave claimed out of thin air is neither paid
 * nor priced. Payouts are spaced, capped per member and capped against the
 * bank, a refund like a wave: it cannot serve to farm. The caps and the
 * counted waves live in the store, not in memory: a restart must not reset
 * them. Each payout comes in the share of the cap of the player's level,
 * prestige included, and under that cap: a beginner takes 200 ROY a day, not
 * 12 000.
 */
import { randomUUID } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { royCap, royShare, type Standing } from "@/game/data/progression"
import { purchasePrice, waveReward } from "@/game/data/pricing"
import { WAVES } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { SPAWN_RULES } from "@/game/data/zombies/spawn-rules"
import { ZOMBIES } from "@/game/data/zombies/index"
import type { PaymentResult } from "@/shared/types/wallet"
import type { createDiscordAuth } from "./discord-auth.ts"
import type { GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { openReceipt, sealReceipt } from "./roy-receipt.ts"
import { standingOf } from "./standing.ts"

const DEFAULT_URL = "https://roy.leroyaume.fun"
/** The two addresses of the ROY API: the dev one goes with the dev keys. */
const API_URLS: Readonly<Record<string, string>> = { roy: "https://roy.leroyaume.fun", "dev-roy": "https://dev-roy.leroyaume.fun" }
const TIMEOUT_MS = 8000
/** The ceiling of a ROY day for one player, whatever the level: the greatest cap of the table. The cap of a level is `royCap`. */
const DAILY_REWARD = 15_000
/** Share of the bank all the players together can win per UTC day. */
const BANK_SHARE = 0.02
/** A wave and the break after it take longer than this. */
const REWARD_SPACING_MS = 60_000
/** A weapon bought at the armoury is sold back during the same break, never later than this. */
const REFUND_WINDOW_MS = 15 * 60 * 1000
/** ROY requests one member may make within the window. */
const WINDOW_MS = 10_000
const WALLET_BURST = 10
const ACTION_BURST = 20
/** Most zombies one wave can claim, whatever the difficulty or the squad. */
const MAX_LOOT_PER_WAVE = WAVES.maxCount
/** ROY the rare draw of a gilded body is worth. */
const GILDED_JACKPOT_ROY = 500
/** Share of the gilded bodies worth the jackpot: one in ten. The others drop 1, 5 or 10 like any kill. */
const GILDED_JACKPOT_CHANCE = 0.1
const ITEM_NAMES: Readonly<Record<string, string>> = {
  weapon: "arme",
  upgrade: "amélioration",
  forge: "amélioration de rareté",
  armory: "arme",
  reroll: "nouveau choix d’armes",
  ammo: "munitions",
  grenade: "grenade",
  medkit: "kit de soin",
  "second-chance": "seconde chance",
  "tune-damage": "amélioration des dégâts",
  "tune-accuracy": "amélioration de la précision",
  "tune-magazine": "amélioration du chargeur",
  "tune-rate": "amélioration de la cadence",
  "tune-reload": "amélioration du rechargement",
  "tune-crit": "amélioration des coups critiques",
  "tune-pierce": "amélioration perçante",
}

export interface RoyConfig {
  apiKey: string
  /** Without a trailing slash. */
  url: string
  dailyReward: number
  bankShare: number
}

/**
 * The ROY a zombie kill drops by chance: 1 (70 %), 5 (25 %) or 10 (5 %). The
 * draws above 1 shrink with `share`, so a wave of many zombies does not pay
 * several times a wave of few.
 */
const lootRoy = (roll: number, share = 1) => (roll >= 1 - 0.05 * share ? 10 : roll >= 1 - 0.3 * share ? 5 : 1)

/**
 * Share of the rich draws a kill of `wave` keeps: whole for the first ten
 * waves, then down to a fifth, since the horde grows from 60 to 400 zombies.
 */
export const lootShare = (wave: number) => (wave <= 10 ? 1 : Math.max(0.08, (10 / wave) ** 0.65))

/** The ROY a gilded body drops: the jackpot one time in ten, the common loot the rest. */
const gildedRoy = (roll: number, share: number) =>
  roll < GILDED_JACKPOT_CHANCE ? GILDED_JACKPOT_ROY : lootRoy((roll - GILDED_JACKPOT_CHANCE) / (1 - GILDED_JACKPOT_CHANCE), share)

/** The ceiling of a day for a member: the cap of their level, prestige included, under the ceiling of the installation when it is lower. */
const capOf = (settings: RoyConfig, standing: Standing) => Math.min(settings.dailyReward, royCap(standing.level, standing.prestige))

/** The zombies a run may claim, or `null` when the report cannot be true. */
const lootIn = (value: unknown, wave: number): Record<string, number> | null => {
  if (value === undefined || value === null) return {}

  if (typeof value !== "object" || Array.isArray(value)) return null

  const kills: Record<string, number> = {}
  let total = 0

  for (const [kind, count] of Object.entries(value as Record<string, unknown>)) {
    if (!Object.hasOwn(ZOMBIES, kind) || !Number.isInteger(count) || Number(count) < 0) return null

    const counted = Number(count)
    const allowed = kind === GOLD_ZOMBIE_KIND ? (wave % SPAWN_RULES.goldEvery === 0 && wave < WAVES.total ? 1 : 0) : counted

    if (kind === GOLD_ZOMBIE_KIND && counted !== 1) return null

    total += allowed
    if (allowed > 0) kills[kind] = allowed
  }

  return total <= MAX_LOOT_PER_WAVE ? kills : null
}

/** The ROY the zombies of one wave are worth: every kill is a roll, the gilded body included. */
const lootOf = (kills: Record<string, number>, roll: () => number, wave: number) => {
  const share = lootShare(wave)

  return Object.entries(kills).reduce(
    (total, [kind, count]) =>
      total + Array.from({ length: count }, () => (kind === GOLD_ZOMBIE_KIND ? gildedRoy : lootRoy)(roll(), share)).reduce((sum, roy) => sum + roy, 0),
    0,
  )
}

/** @returns `null` when ROY is not set up: nothing can then be bought or paid. */
export const royConfig = (env: Record<string, string | undefined>, signInConfigured: boolean): RoyConfig | null => {
  if (!env.ROY_API_KEY) return null
  // Nobody to debit without knowing who plays.
  if (!signInConfigured) throw new Error("ROY_API_KEY needs Discord sign-in")

  const given = env.ROY_API_BASE_URL
  const url = (API_URLS[given ?? ""] ?? given ?? DEFAULT_URL).replace(/\/+$/, "")
  const dailyReward = Number(env.ROY_DAILY_REWARD ?? DAILY_REWARD)
  const bankShare = Number(env.ROY_BANK_SHARE ?? BANK_SHARE)
  // A cap nobody can read is no cap: broken settings must stop the server,
  // and the key must not travel in clear to another address.
  if (!/^https:\/\//.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) {
    throw new Error("ROY_API_BASE_URL must be roy, dev-roy, an https address, or a local test address")
  }
  if (!Number.isInteger(dailyReward) || dailyReward < 0) throw new Error("ROY_DAILY_REWARD must be a whole number of ROY")
  if (!Number.isFinite(bankShare) || bankShare <= 0 || bankShare > 1) throw new Error("ROY_BANK_SHARE must be between 0 and 1")

  return { apiKey: env.ROY_API_KEY, url, dailyReward, bankShare }
}

/** The calls to the ROY API, the key with them. */
export const createRoyBank = (send: typeof fetch = fetch) => {
  const call = ({ apiKey, url }: RoyConfig, path: string, body?: object) =>
    send(url + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${apiKey}`, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

  const balanceOf = async (settings: RoyConfig, discordId: string) => {
    const response = await call(settings, `/players/${discordId}`)

    if (!response.ok) return null

    return ((await response.json()) as { balance: number }).balance
  }

  const pay = async (
    settings: RoyConfig,
    discordId: string,
    amount: number,
    reason: string,
    // Sent again after a lost answer, it is applied once.
    transactionID: string = randomUUID(),
  ): Promise<{
    result: PaymentResult
    balance: number | null
  }> => {
    // The same id is sent again: the API applies it once.
    const payment = { transactionID, discordID: discordId, amount, reason }
    const attempt = () => call(settings, "/bank/payments", payment)
    let response = await attempt().catch(() => null)
    if (!response || response.status >= 500) response = await attempt()
    if (response.status === 404) {
      return { result: "unknown-player", balance: null }
    }
    if (!response.ok && response.status !== 422) {
      throw new Error(`Payment ${payment.transactionID} refused: ${response.status}`)
    }

    const { balance } = (await response.json()) as { balance?: number }
    return {
      result: response.ok ? "paid" : "insufficient",
      balance: balance ?? (await balanceOf(settings, discordId)),
    }
  }

  return { call, balanceOf, pay }
}

export const createRoyApi = (
  config: RoyConfig | null,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  store: GameStore,
  { fetch: send = fetch, now = Date.now, random = Math.random, secret = "" } = {},
) => {
  /** The UTC day of `now`: the key of the daily caps. */
  const utcDay = () => new Date(now()).toISOString().slice(0, 10)
  /** Members with a reward under way: one payout at a time. */
  const paying = new Set<string>()
  /** Calls of each member within the window. */
  const hits = new Map<string, number[]>()
  /** What the store is asked for each member, one after the other. */
  const asking = new Map<string, Promise<unknown>>()

  /**
   * Asks the store for one member alone. The store answers later: two
   * requests of the same member must not read the same run, nor the same
   * open order, before either wrote it.
   */
  const alone = <T>(discordId: string, ask: () => Promise<T>): Promise<T> => {
    // A call that failed must not fail the next one: only its turn is kept.
    const run = (asking.get(discordId) ?? Promise.resolve()).then(ask)
    const turn = run.catch(() => undefined)

    asking.set(
      discordId,
      turn.finally(() => {
        if (asking.get(discordId) === turn) asking.delete(discordId)
      }),
    )
    return run
  }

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
  const track = async (discordId: string, declared: unknown) => {
    if (!Number.isInteger(declared) || Number(declared) < 1) return

    const run = await store.royRun(discordId)

    const best = run?.reached ?? 0
    const target = Math.min(Number(declared), best + 1, WAVES.total)

    if (target <= best) {
      if (run?.tracked !== target) await store.royTrackRun(discordId, target, best, run?.advancedAt ?? 0)
      return
    }

    const last = run?.advancedAt ?? 0

    if (last && now() - last < REWARD_SPACING_MS) return

    await store.royTrackRun(discordId, target, target, now())
  }

  const { call, balanceOf, pay } = createRoyBank(send)

  const purchase = async (settings: RoyConfig, discordId: string, text: string | null) => {
    let order: {
      item?: unknown
      wave?: unknown
      weapon?: {
        id: string
        rarity: number
      }
    }

    try {
      order = JSON.parse(text ?? "") ?? {}
    } catch {
      return null
    }

    const { item, wave, weapon } = order

    if (typeof item !== "string") return null
    if (!Number.isInteger(wave) || Number(wave) < 1) return null

    // The wave of the server, not the one asked: a run cannot shop at the
    // prices of another. A purchase whose answer was lost is sent again with
    // its transaction: the member pays once. Anything else is a new one.
    const bought = await alone(discordId, async () => {
      await track(discordId, wave)

      const run = await store.royRun(discordId)

      const price = run && purchasePrice(item, run.tracked, weapon)

      if (!run || price === null) return { run, price, transaction: "" }

      const key = JSON.stringify([item, run.tracked, weapon ?? null])
      const open = await store.royOrder(discordId)

      const transaction = open?.key === key ? open.transaction : randomUUID()

      await store.royRememberOrder(discordId, key, transaction)
      return { run, price, transaction }
    })

    if (!bought.run || bought.price === null) return null

    const { tracked } = bought.run
    const outcome = await pay(settings, discordId, bought.price, `Pixel Siege : ${ITEM_NAMES[item]} (vague ${tracked})`, bought.transaction)
    await store.royForgetOrder(discordId)
    log("roy purchase", { discord: discordId, item, wave: tracked, price: bought.price, result: outcome.result })

    if (outcome.result !== "paid") return { ...outcome, receipt: null }

    const receipt = { discordID: discordId, transactionID: bought.transaction, item, price: bought.price, at: now() }

    await store.savePurchase({ transaction: bought.transaction, player: discordId, item, price: bought.price, wave: tracked, at: receipt.at })
    return {
      ...outcome,
      receipt: sealReceipt(secret, receipt),
    }
  }

  /** A weapon sold back during its break: paid out of the bank like a wave, against the receipt of its purchase. */
  const refund = async (
    settings: RoyConfig,
    discordId: string,
    text: string | null,
  ): Promise<{
    result: PaymentResult
    balance: number | null
  } | null> => {
    let sealed: unknown

    try {
      sealed = JSON.parse(text ?? "")?.receipt
    } catch {
      return null
    }

    const refused = (reason: string, result: PaymentResult = "unavailable") => {
      log("roy refund", { discord: discordId, reason, result })
      return { result, balance: null }
    }
    const proved = typeof sealed === "string" ? openReceipt(secret, sealed) : null

    if (!proved) return refused("forged")
    if (proved.discordID !== discordId) return refused("another-player")

    const purchase = await store.purchase(proved.transactionID)

    // The receipt only points at the purchase: the store says what it was.
    if (!purchase || purchase.player !== discordId || purchase.item !== proved.item || purchase.price !== proved.price || purchase.at !== proved.at) {
      return refused("unknown")
    }
    if (purchase.refundedAt !== 0) return refused("already-refunded")

    const age = now() - purchase.at

    if (age < 0 || age > REFUND_WINDOW_MS) return refused("too-old")
    if (paying.has(discordId)) return refused("under-way")

    paying.add(discordId)

    try {
      const day = utcDay()
      const budget = await budgetOf(settings, day)

      if (budget === null) return refused("no-budget")
      // A weapon sold back is paid what it cost, under the cap of the day like any payout.
      if ((await store.royEarned(day, discordId)) + purchase.price > capOf(settings, await standingOf(store, `discord:${discordId}`)))
        return refused("daily-cap")
      if (purchase.price > budget) return refused("bank-cap")
      // Marked before the payout, and unmarked if the bank pays nothing: two
      // refunds of one purchase are never both paid.
      if (!(await store.setPurchaseRefunded(purchase.transaction, now()))) return refused("already-refunded")

      const payout = {
        transactionID: randomUUID(),
        discordID: discordId,
        amount: purchase.price,
        reason: `Pixel Siege : arme revendue (vague ${purchase.wave})`,
      }
      const response = await call(settings, "/bank/payouts", payout)

      if (!response.ok) {
        await store.setPurchaseRefunded(purchase.transaction, null)
        return refused(`bank-${response.status}`)
      }

      await store.roySpendBudget(day, budget - purchase.price)
      await store.royEarn(day, discordId, purchase.price)
      log("roy refund", { discord: discordId, item: purchase.item, wave: purchase.wave, price: purchase.price, result: "paid" })

      const { balance } = (await response.json()) as { balance?: number }

      return {
        result: "paid",
        balance: balance ?? null,
      }
    } finally {
      paying.delete(discordId)
    }
  }

  /** What the bank can still pay out that day, `null` when it cannot be known. */
  const budgetOf = async (settings: RoyConfig, day: string) => {
    const kept = await store.royBudget(day)

    if (kept !== null) return kept

    const bank = await call(settings, "/bank")

    if (!bank.ok) return null

    const { balance } = (await bank.json()) as { balance: number }
    const budget = Number.isFinite(balance) ? Math.max(0, Math.floor(balance * settings.bankShare)) : 0

    await store.roySpendBudget(day, budget)
    return budget
  }

  const reward = async (settings: RoyConfig, discordId: string, text: string | null) => {
    let body: {
      wave?: unknown
      kills?: unknown
    } | null = null

    try {
      body = JSON.parse(text ?? "") as {
        wave?: unknown
        kills?: unknown
      } | null
    } catch {
      return null
    }

    const wave = body?.wave

    if (!Number.isInteger(wave) || Number(wave) < 1) return null

    const kills = lootIn(body?.kills, Number(wave))

    if (kills === null) return null

    const { reached, run } = await alone(discordId, async () => {
      const reached = (await store.royRun(discordId))?.reached ?? 0

      await track(discordId, wave)
      return {
        reached,
        run: await store.royRun(discordId),
      }
    })

    if (run === null) return null

    // Loot only follows a wave the run reaches for the first time: a wave the
    // player goes back to is neither paid again nor claimed again.
    const loot = run.reached > reached ? lootOf(kills, random, Number(wave)) : 0
    // Every payout comes under the cap of the player's level, prestige included, and in its share.
    const standing = await standingOf(store, `discord:${discordId}`)

    const cap = capOf(settings, standing)
    const amount = Math.round((waveReward(run.tracked) + loot) * royShare(royCap(standing.level, standing.prestige)))
    const kept = (reason: string) => {
      log("roy reward", { discord: discordId, wave: run.tracked, loot, level: standing.level, prestige: standing.prestige, amount, result: reason })
      return { amount: 0, balance: null }
    }

    if (run.rewardedAt && now() - run.rewardedAt < REWARD_SPACING_MS) return kept("too-soon")
    if ((await store.royEarned(utcDay(), discordId)) + amount > cap) return kept("daily-cap")
    if (paying.has(discordId)) return kept("under-way")

    paying.add(discordId)

    try {
      const day = utcDay()
      const budget = await budgetOf(settings, day)

      if (budget === null) return kept("no-budget")

      if (amount > budget) return kept("bank-cap")
      // Counted before the payout: one that fails unanswered may have passed.
      await store.roySpendBudget(day, budget - amount)
      await store.royEarn(day, discordId, amount)
      await store.royRewardedAt(discordId, now())
      const payout = { transactionID: randomUUID(), discordID: discordId, amount, reason: `Pixel Siege : vague ${run.tracked} passée` }
      const response = await call(settings, "/bank/payouts", payout)

      if (!response.ok) return kept(`bank-${response.status}`)

      const { balance } = (await response.json()) as { balance?: number }

      log("roy reward", { discord: discordId, wave: run.tracked, loot, result: "paid" })
      return {
        amount,
        balance: balance ?? null,
      }
    } finally {
      paying.delete(discordId)
    }
  }

  const reply = (response: ServerResponse, status: number, body?: object) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(body && JSON.stringify(body))
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const user = userOf(request)

    if (pathname === "/api/roy/wallet" && request.method === "GET") {
      if (!config || !user) return reply(response, 200, { enabled: false })
      // Each read asks the bank: a member cannot rally it through this server.
      if (tooMany(user.id, WALLET_BURST)) return reply(response, 429)

      const balance = await balanceOf(config, user.id).catch(() => null)
      return reply(response, 200, { enabled: true, balance })
    }

    const actions = { "/api/roy/purchases": purchase, "/api/roy/refunds": refund, "/api/roy/rewards": reward }
    const action = actions[pathname as keyof typeof actions]

    if (!action || request.method !== "POST") return reply(response, 404)
    if (!config || !user) return reply(response, 404)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") {
      return reply(response, 415)
    }
    if (tooMany(user.id, ACTION_BURST)) return reply(response, 429)

    const outcome = await action(config, user.id, await readBody(request))
    return outcome ? reply(response, 200, outcome) : reply(response, 400)
  }

  /** @returns False when the request is not about ROY. */
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (!pathname.startsWith("/api/roy/")) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("ROY request failed", error)
      reply(response, 502)
    })
    return true
  }
}
