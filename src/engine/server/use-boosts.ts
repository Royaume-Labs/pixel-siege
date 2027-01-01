/*
 * The XP boosts of the shop: how many of each the player holds, which one runs
 * and until when, the purchase of one and the start of another, as the server
 * tells and decides them. Nothing is kept or counted in the browser.
 */
import { useCallback, useState } from "react"
import type { BoostId } from "@/game/data/boosts"
import { BOOST_REFUSALS } from "@/engine/server/refusals"
import { answerOf, jsonBody, saleRefusalOf, type Answer } from "@/engine/server/answer"

/** Why the server sold or started no boost: the refusals of a sale, or one a boost alone knows; `failed` is any other answer, or none. */
export type BoostRefusal = keyof typeof BOOST_REFUSALS

/** How many of each boost the player holds. */
export type BoostStock = ReadonlyMap<BoostId, number>

/** The boost that runs, and when it ends (milliseconds of the epoch). */
export interface BoostRunning {
  id: BoostId
  endsAt: number
}

/** What the server says of the boosts of a player. */
interface Boosts {
  stock: readonly {
    id: BoostId
    count: number
  }[]
  running: BoostRunning | null
  prices: Readonly<Record<BoostId, number>>
}

/** How the server refuses a boost: as it refuses a sale, and a 409 by its body. */
const refusalOf = (answer: Answer): BoostRefusal | null => {
  if (answer.status === 409) return answer.code === "empty" ? "empty" : "running"

  return saleRefusalOf(answer)
}

/**
 * The boosts of the shop, as the server tells them.
 *
 * - `stock`: how many of each boost the player holds, `null` until the server answered.
 * - `running`: the boost that runs with its end, `null` until the server answered and when none runs.
 * - `prices`: what each costs, `null` until the server answered.
 * - `refresh`: reads all three again.
 * - `buy(boost)`: buys one for ROY; `buying` while asked, `error` says why not.
 * - `start(boost)`: starts one of the stock, one at a time; `starting` while asked, `startError` says why not.
 */
export const useBoosts = () => {
  const [stock, setStock] = useState<BoostStock | null>(null)
  const [running, setRunning] = useState<BoostRunning | null>(null)
  const [prices, setPrices] = useState<Readonly<Record<BoostId, number>> | null>(null)
  /** True while a purchase is answered. */
  const [buying, setBuying] = useState(false)
  /** Why the last purchase was refused, as the player reads it; `""` when it was paid. */
  const [error, setError] = useState("")
  /** True while a start is answered. */
  const [starting, setStarting] = useState(false)
  /** Why the last start was refused, as the player reads it; `""` when it began. */
  const [startError, setStartError] = useState("")

  const keep = (boosts: Partial<Boosts>) => {
    // What is held and what runs is the server's: read from it, never counted here.
    if (boosts.stock) setStock(new Map(boosts.stock.map(({ id, count }) => [id, count] as const)))
    if (boosts.running !== undefined) setRunning(boosts.running)
    if (boosts.prices) setPrices(boosts.prices)
  }

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/shop/boosts")

      if (!response.ok) throw new Error(`Status ${response.status}`)

      keep((await response.json()) as Boosts)
    } catch (error) {
      console.error("Cannot read the boosts", error)
    }
  }, [])

  /** Asks `path` for `boost`, and keeps what the answer says is held and running; the refusal when there is one. */
  const order = useCallback(async (path: string, boost: BoostId): Promise<BoostRefusal | null> => {
    try {
      const answer = await answerOf(await fetch(path, jsonBody("POST", { boost })))
      const refusal = refusalOf(answer)

      if (refusal) return refusal

      keep((answer.body ?? {}) as Partial<Boosts>)
      return null
    } catch (error) {
      console.error("Cannot order a boost", error)
      return "failed"
    }
  }, [])

  const buy = useCallback(async (boost: BoostId): Promise<boolean> => {
    setBuying(true)
    setError("")

    try {
      const refusal = await order("/api/shop/boosts", boost)
      if (refusal) setError(BOOST_REFUSALS[refusal])
      return refusal === null
    } finally {
      setBuying(false)
    }
  }, [order])

  const start = useCallback(async (boost: BoostId): Promise<boolean> => {
    setStarting(true)
    setStartError("")

    try {
      const refusal = await order("/api/boosts/start", boost)
      if (refusal) setStartError(BOOST_REFUSALS[refusal])
      return refusal === null
    } finally {
      setStarting(false)
    }
  }, [order])

  return { stock, running, prices, buying, error, starting, startError, refresh, buy, start }
}
