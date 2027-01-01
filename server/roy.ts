/*
 * The player's ROY (https://roy.leroyaume.fun/openapi.json).
 * `GET /api/roy/wallet` reads the balance, `POST /api/roy/purchases` pays a
 * station to the bank and answers a signed receipt, `POST /api/roy/refunds`
 * pays a weapon back against that receipt, `POST /api/roy/rewards` pays a
 * cleared wave out of it, with the ROY the zombies of that wave dropped on
 * top of it.
 * Only the signed-in member is debited or credited, and this server decides
 * every amount: it counts the waves of each run itself, one new wave at a
 * time, so a wave claimed out of thin air is neither paid nor priced.
 * Payouts are spaced, capped per member and capped against the bank, a
 * refund like a wave: it cannot serve to farm. The caps and the counted
 * waves live in the store, not in memory: a restart must not reset them.
 * Each payout comes in the share of the cap of the player's level, prestige
 * included, and under that cap: a beginner takes 200 ROY a day, not 12 000.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { royCap, royShare } from "@/game/data/progression"
import { purchasePrice, waveReward } from "@/game/data/pricing"
import { WAVES } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { SPAWN_RULES } from "@/game/data/zombies/spawn-rules"
import { ZOMBIES } from "@/game/data/zombies/index"
import type { PaymentResult } from "@/shared/types/wallet"
import type { Bank } from "./bank.ts"
import type { createDiscordAuth } from "./discord-auth.ts"
import type { CountersStore, ProfileStore, RoyStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, createBurst, discordKey, utcDay, type PlayerQueue } from "./route-scaffold.ts"
import { openReceipt, sealReceipt } from "./roy-receipt.ts"
import { standingOf } from "./standing.ts"

/** A wave and the break after it take longer than this. */
const REWARD_SPACING_MS = 60_000
/** A weapon bought at the armoury is sold back during the same break, never later than this. */
const REFUND_WINDOW_MS = 15 * 60 * 1000
/** ROY wallet reads one member may make within the window. */
const WALLET_BURST = 10
/** ROY actions one member may make within the window. */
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

export const createRoyApi = (
  bank: Bank,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  store: RoyStore & ProfileStore & CountersStore,
  {
    now = Date.now,
    random = Math.random,
    secret = "",
    /** The calls of this player, one at a time, shared with the other APIs. */
    queue,
  }: {
    now?: () => number
    random?: () => number
    secret?: string
    queue: PlayerQueue
  },
) => {
  /**
   * Asks the store for one member alone. The store answers later: two
   * requests of the same member must not read the same run, nor the same
   * open order, before either wrote it.
   */
  const alone = queue
  /** True past the burst: the member is calling too fast. */
  const walletBurst = createBurst(WALLET_BURST, now)
  const actionBurst = createBurst(ACTION_BURST, now)
  const day = () => utcDay(now())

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

  const purchase = async (discordId: string, body: Record<string, unknown> | null) => {
    // The weapon of an order, as the armoury prices it: the browser sends what it holds.
    const { item, wave, weapon } = (body ?? {}) as {
      item?: unknown
      wave?: unknown
      weapon?: {
        id: string
        rarity: number
      }
    }

    if (typeof item !== "string") return null
    if (typeof wave !== "number" || !Number.isInteger(wave) || wave < 1) return null

    const player = { key: discordKey(discordId), discordId }
    // The wave of the server, not the one asked: a run cannot shop at the
    // prices of another. A purchase whose answer was lost is sent again with
    // its transaction: the member pays once. Anything else is a new one.
    const bought = await alone(player.key, async () => {
      await track(discordId, wave)

      const run = await store.royRun(discordId)

      const price = run && purchasePrice(item, run.tracked, weapon)

      if (!run || price === null) return { run, price, transaction: "" }

      const key = JSON.stringify([item, run.tracked, weapon ?? null])

      return {
        run,
        price,
        transaction: await bank.orderOf(player, key),
      }
    })

    if (!bought.run || bought.price === null) return null

    const { tracked } = bought.run
    const outcome = await bank.charge(player, bought.price, `Pixel Siege : ${ITEM_NAMES[item]} (vague ${tracked})`, bought.transaction)
    log("roy purchase", { discord: discordId, item, wave: tracked, price: bought.price, result: outcome.result })

    // A refused payment forgets its order at once; a paid one keeps it until the purchase is written, then is forgotten.
    if (outcome.result !== "paid") {
      await bank.forgetOrder(player)
      return { ...outcome, receipt: null }
    }

    const receipt = { discordID: discordId, transactionID: bought.transaction, item, price: bought.price, at: now() }

    await store.savePurchase({ transaction: bought.transaction, player: discordId, item, price: bought.price, wave: tracked, at: receipt.at })
    await bank.forgetOrder(player)
    return {
      ...outcome,
      receipt: sealReceipt(secret, receipt),
    }
  }

  /** A weapon sold back during its break: paid out of the bank like a wave, against the receipt of its purchase. */
  const refund = async (
    discordId: string,
    body: Record<string, unknown> | null,
  ): Promise<{
    result: PaymentResult
    balance: number | null
  } | null> => {
    if (!body) return null

    const player = { key: discordKey(discordId), discordId }
    const sealed: unknown = body.receipt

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
    if (!bank.enter(player)) return refused("under-way")

    try {
      const today = day()
      const budget = await bank.budgetOf(today)

      if (budget === null) return refused("no-budget")
      // A weapon sold back is paid what it cost, under the cap of the day like any payout.
      if ((await store.royEarned(today, discordId)) + purchase.price > bank.capOf(await standingOf(store, player.key))) return refused("daily-cap")
      if (purchase.price > budget) return refused("bank-cap")
      // Marked before the payout, and unmarked if the bank pays nothing: two
      // refunds of one purchase are never both paid.
      if (!(await store.setPurchaseRefunded(purchase.transaction, now()))) return refused("already-refunded")

      const paid = await bank.payout(discordId, purchase.price, `Pixel Siege : arme revendue (vague ${purchase.wave})`)

      if (!paid.ok) {
        await store.setPurchaseRefunded(purchase.transaction, null)
        return refused("bank-refused")
      }

      await store.roySpendBudget(today, budget - purchase.price)
      await store.royEarn(today, discordId, purchase.price)
      log("roy refund", { discord: discordId, item: purchase.item, wave: purchase.wave, price: purchase.price, result: "paid" })

      return { result: "paid", balance: paid.balance }
    } finally {
      bank.leave(player)
    }
  }

  const reward = async (discordId: string, body: Record<string, unknown> | null) => {
    const wave = body?.wave

    if (typeof wave !== "number" || !Number.isInteger(wave) || wave < 1) return null

    const kills = lootIn(body?.kills, wave)

    if (kills === null) return null

    const player = { key: discordKey(discordId), discordId }
    const { reached, run } = await alone(player.key, async () => {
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
    const loot = run.reached > reached ? lootOf(kills, random, wave) : 0
    // Every payout comes under the cap of the player's level, prestige included, and in its share.
    const standing = await standingOf(store, player.key)

    const cap = bank.capOf(standing)
    const amount = Math.round((waveReward(run.tracked) + loot) * royShare(royCap(standing.level, standing.prestige)))
    const kept = (reason: string) => {
      log("roy reward", { discord: discordId, wave: run.tracked, loot, level: standing.level, prestige: standing.prestige, amount, result: reason })
      return { amount: 0, balance: null }
    }

    if (run.rewardedAt && now() - run.rewardedAt < REWARD_SPACING_MS) return kept("too-soon")
    if ((await store.royEarned(day(), discordId)) + amount > cap) return kept("daily-cap")
    if (!bank.enter(player)) return kept("under-way")

    try {
      const today = day()
      const budget = await bank.budgetOf(today)

      if (budget === null) return kept("no-budget")

      if (amount > budget) return kept("bank-cap")
      // Counted before the payout: one that fails unanswered may have passed.
      await store.roySpendBudget(today, budget - amount)
      await store.royEarn(today, discordId, amount)
      await store.royRewardedAt(discordId, now())
      const paid = await bank.payout(discordId, amount, `Pixel Siege : vague ${run.tracked} passée`)

      if (!paid.ok) return kept("bank-refused")

      log("roy reward", { discord: discordId, wave: run.tracked, loot, result: "paid" })
      return { amount, balance: paid.balance }
    } finally {
      bank.leave(player)
    }
  }

  const reply = (response: ServerResponse, status: number, body?: object) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(body && JSON.stringify(body))
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const user = userOf(request)

    if (pathname === "/api/roy/wallet" && request.method === "GET") {
      if (!bank.selling || !user) return reply(response, 200, { enabled: false })
      // Each read asks the bank: a member cannot rally it through this server.
      if (walletBurst(user.id)) return reply(response, 429)

      return reply(response, 200, { enabled: true, balance: await bank.balanceOf(user.id) })
    }

    const actions = { "/api/roy/purchases": purchase, "/api/roy/refunds": refund, "/api/roy/rewards": reward }
    const action = actions[pathname as keyof typeof actions]

    if (!action || request.method !== "POST") return reply(response, 404)
    if (!bank.selling || !user) return reply(response, 404)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") {
      return reply(response, 415)
    }
    if (actionBurst(user.id)) return reply(response, 429)

    const outcome = await action(user.id, await bodyIn(request))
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
