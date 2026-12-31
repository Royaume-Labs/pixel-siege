/*
 * The XP boosts of the shop: how many of each the player holds, which one runs
 * and until when, the purchase of one and the start of another, as the server
 * tells and decides them. Nothing is kept or counted in the browser.
 */
import { useCallback, useState } from "react"
import type { BoostId } from "@/game/data/boosts"

/** Why the server sold or started no boost; `failed` is any other answer, or none. */
export type BoostRefusal = "insufficient" | "unknown-player" | "running" | "empty" | "failed"

/** What a refusal says to the player. */
export const BOOST_REFUSALS: Readonly<Record<BoostRefusal, string>> = {
  insufficient: "Pas assez de ROY.",
  "unknown-player": "Aucun compte ROY : connectez-vous d’abord au casino.",
  running: "Un boost tourne déjà : attendez la fin de celui-ci.",
  empty: "Vous ne tenez pas ce boost en réserve.",
  failed: "La boutique ne répond pas. Réessayez dans un instant.",
}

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

const json = (body: object) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

/** What the body of an answer says of its refusal: the server writes it as `error`; `undefined` when there is none. */
const resultOf = async (response: Response) => {
  try {
    const body = (await response.json()) as {
      error?: unknown
      result?: unknown
    }
    return body.error ?? body.result
  } catch {
    return undefined
  }
}

/**
 * How the server refuses a boost: 402 short of ROY, 503 ROY not set up, a 404
 * only where its body says the player has no ROY account (a route the server
 * lacks answers 404 as well), a 409 by its body. Anything else is `failed`.
 */
const refusalOf = async (response: Response): Promise<BoostRefusal | null> => {
  if (response.ok) return null
  if (response.status === 402) return "insufficient"
  if (response.status === 503) return "unknown-player"
  if (response.status === 404 && (await resultOf(response)) === "unknown-player") return "unknown-player"
  if (response.status === 409) return (await resultOf(response)) === "empty" ? "empty" : "running"

  return "failed"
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

  /** Asks `path` for `boost`, and keeps what the answer says is held and running. */
  const order = useCallback(async (path: string, boost: BoostId): Promise<BoostRefusal | null> => {
    try {
      const response = await fetch(path, json({ boost }))

      const refusal = await refusalOf(response)

      if (refusal) return refusal

      keep((await response.json()) as Partial<Boosts>)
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
