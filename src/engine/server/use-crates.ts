/*
 * The purchase of a crate of the boutique. A crate is bought from the server,
 * which alone draws what it holds and says it in its answer: the browser only
 * shows it. The opening itself is `useCrateOpening`.
 */
import { useCallback, useRef, useState } from "react"
import type { CrateDrop, CrateId } from "@/game/data/crates"
import { SHOP_REFUSALS } from "@/engine/server/refusals"
import { answerOf, jsonBody, saleRefusalOf } from "@/engine/server/answer"

/**
 * The purchase of a crate. `buyCrate` asks the server and gives back what it
 * drew, or `null` and says why in `error`: a crate refused opens nothing.
 * `busy` is true from the crate paid for until `release` is called, once its
 * opening is over: no second crate is asked meanwhile.
 */
export const useCrates = () => {
  /** True while the server is asked. */
  const [buying, setBuying] = useState(false)
  /** Why the last purchase was refused, as the player reads it; `""` when it was paid. */
  const [error, setError] = useState("")
  /** A crate was paid for and its opening is not over yet. */
  const [busy, setBusy] = useState(false)
  const held = useRef(false)

  const buyCrate = useCallback(async (crate: CrateId): Promise<readonly CrateDrop[] | null> => {
    // An opening under way: the request is not even sent.
    if (held.current) return null

    setBuying(true)
    setError("")

    try {
      const answer = await answerOf(await fetch("/api/shop/crates", jsonBody("POST", { crate })))
      const refusal = saleRefusalOf(answer)

      // A refusal is said as the player reads it, and logged nowhere: the server said why.
      if (refusal) {
        setError(SHOP_REFUSALS[refusal])
        return null
      }

      const { drops } = (answer.body ?? {}) as { drops?: unknown }

      // An answer without a list of drops says nothing of the crate: not one opens on it.
      if (!Array.isArray(drops)) throw new Error("The answer holds no drops")

      held.current = true
      setBusy(true)
      return drops as readonly CrateDrop[]
    } catch (error) {
      console.error("Cannot buy a crate", error)
      setError(SHOP_REFUSALS.failed)
      return null
    } finally {
      setBuying(false)
    }
  }, [])

  /** The opening of the crate paid for is over: a crate may be bought again. */
  const release = useCallback(() => {
    held.current = false
    setBusy(false)
  }, [])

  return { buying, error, busy, buyCrate, release }
}
