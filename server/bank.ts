/*
 * The bank of the game: every ROY a player pays or is paid goes through
 * here, and the rules of money are decided here alone — the currency the
 * shop sells in, the cap of a day, the budget of the bank. A purchase is
 * one at a time for a player, its transaction written down before the bank
 * is asked and sent again if the answer is lost, so that the bank applies
 * it once; nothing is drawn nor given before the bank says `paid`.
 */
import { randomUUID } from "node:crypto"
import { royCap, type Standing } from "@/game/data/progression"
import type { PaymentResult } from "@/shared/types/wallet"
import type { OrdersStore, RoyStore } from "./game-store.ts"
import type { Player } from "./route-scaffold.ts"

const DEFAULT_URL = "https://roy.leroyaume.fun"
/** The two addresses of the ROY API: the dev one goes with the dev keys. */
const API_URLS: Readonly<Record<string, string>> = { roy: "https://roy.leroyaume.fun", "dev-roy": "https://dev-roy.leroyaume.fun" }
const TIMEOUT_MS = 8000
/** The ceiling of a ROY day for one player, whatever the level: the greatest cap of the table. The cap of a level is `royCap`. */
const DAILY_REWARD = 15_000
/** Share of the bank all the players together can win per UTC day. */
const BANK_SHARE = 0.02

export interface RoyConfig {
  apiKey: string
  /** Without a trailing slash. */
  url: string
  dailyReward: number
  bankShare: number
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

export interface Paid {
  result: PaymentResult
  balance: number | null
  /** The transaction the bank knows: what is given is written down with it. */
  transaction: string
}

/** A purchase the bank is asked to pay, and where its pending order is kept. */
export interface Purchase {
  price: number
  reason: string
  /** The transaction already written down for this purchase, `null` when there is none. */
  transaction: string | null
  /** Writes the order down before the bank is asked. */
  remember(transaction: string): Promise<void>
  /** The bank refused the payment: the pending order is forgotten. */
  forget(): Promise<void>
}

/** What the bank asks of the store: the pending orders of the purchases it pays, and the budget of the day. */
export type BankStore = OrdersStore & Pick<RoyStore, "royBudget" | "roySpendBudget">

export const createBank = (store: BankStore, roy: RoyConfig | null, { fetch: send = fetch } = {}) => {
  const api = createRoyBank(send)
  /** Players with a purchase under way: one at a time. */
  const buying = new Set<string>()
  /** What the shop sells in: test money where there is no bank. */
  const currency: "roy" | "test" = roy ? "roy" : "test"

  /** @returns False when the player already has a purchase under way. */
  const enter = (player: Player) => {
    if (buying.has(player.key)) return false

    buying.add(player.key)
    return true
  }

  /** The purchase is over, paid or not: the player may buy again. */
  const leave = (player: Player) => {
    buying.delete(player.key)
  }

  /** Asks the bank for `price`: the transaction is sent again as it is, and the bank applies it once. */
  const charge = async (player: Player, price: number, reason: string, transaction: string): Promise<Omit<Paid, "transaction">> => {
    if (!roy) return { result: "unavailable", balance: null }
    // A member alone can be debited: the sign-in knows who plays.
    if (!player.discordId) return { result: "unknown-player", balance: null }

    return api.pay(roy, player.discordId, price, reason, transaction)
  }

  /**
   * The one purchase protocol: the pending transaction is sent again when
   * the order is the same, drawn when it is new, and written down before the
   * bank is asked; a payment the bank refuses is forgotten, one whose answer
   * never comes stays written, for the next try to send it again. A payment
   * the bank accepted keeps its order until what it bought is written, so
   * that a purchase interrupted between the two is finished, not paid twice.
   */
  const settle = async (player: Player, purchase: Purchase): Promise<Paid> => {
    const transaction = purchase.transaction ?? randomUUID()

    await purchase.remember(transaction)

    const outcome = await charge(player, purchase.price, purchase.reason, transaction)

    if (outcome.result !== "paid") await purchase.forget()
    return { ...outcome, transaction }
  }

  /** The protocol over the pending orders of the store: what the shop pays through. */
  const pay = async (player: Player, key: string, price: number, reason: string): Promise<Paid> => {
    const open = await store.pendingOrder(player.key)

    return settle(player, {
      price,
      reason,
      transaction: open?.key === key ? open.transaction : null,
      remember: (transaction) => store.rememberOrder(player.key, key, transaction),
      forget: () => store.forgetOrder(player.key),
    })
  }

  /** The pending transaction of an order, remembered: for a purchase that queues its own reads, as ROY does. */
  const orderOf = async (player: Player, key: string): Promise<string> => {
    const open = await store.pendingOrder(player.key)
    const transaction = open?.key === key ? open.transaction : randomUUID()

    await store.rememberOrder(player.key, key, transaction)
    return transaction
  }

  /** Forgets the pending order of a paid purchase, once what it bought is written. */
  const forgetOrder = (player: Player) => store.forgetOrder(player.key)

  /** The balance of a member, `null` where there is no bank or it cannot say. */
  const balanceOf = async (discordId: string): Promise<number | null> => {
    if (!roy) return null

    return api.balanceOf(roy, discordId).catch(() => null)
  }

  /** Pays `amount` out of the bank to a member: whether it did, and the balance after. */
  const payout = async (
    discordId: string,
    amount: number,
    reason: string,
    transaction: string = randomUUID(),
  ): Promise<{
    ok: boolean
    balance: number | null
  }> => {
    if (!roy) return { ok: false, balance: null }

    const response = await api.call(roy, "/bank/payouts", { transactionID: transaction, discordID: discordId, amount, reason })

    if (!response.ok) return { ok: false, balance: null }

    const { balance } = (await response.json()) as { balance?: number }
    return {
      ok: true,
      balance: balance ?? null,
    }
  }

  /** The ceiling of a ROY day for a standing: the cap of their level, prestige included, under the bank's own. */
  const capOf = (standing: Standing) => (roy ? Math.min(roy.dailyReward, royCap(standing.level, standing.prestige)) : 0)

  /** What the bank can still pay out that day, `null` when it cannot be known. */
  const budgetOf = async (day: string): Promise<number | null> => {
    const kept = await store.royBudget(day)

    if (kept !== null) return kept

    if (!roy) return null

    const bank = await api.call(roy, "/bank")

    if (!bank.ok) return null

    const { balance } = (await bank.json()) as { balance: number }
    const budget = Number.isFinite(balance) ? Math.max(0, Math.floor(balance * roy.bankShare)) : 0

    await store.roySpendBudget(day, budget)
    return budget
  }

  return {
    /** What the shop sells in: ROY where the bank is set, test money where it is not. */
    currency,
    /** Whether anything is sold: nothing is sold without a bank. */
    selling: roy !== null,
    /** Where the ROY API is, `null` without a bank. */
    url: roy?.url ?? null,
    enter,
    leave,
    settle,
    pay,
    orderOf,
    charge,
    forgetOrder,
    balanceOf,
    payout,
    capOf,
    budgetOf,
  }
}

export type Bank = ReturnType<typeof createBank>
