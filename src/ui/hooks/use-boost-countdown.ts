import { useEffect, useState } from "react"
import { boostSecondsLeft } from "@/ui/screens/boost-wording"
import type { BoostId } from "@/game/data/boosts"

const SECOND_MS = 1000

/**
 * The seconds left to a boost, read again every second while it runs and
 * never again once it is over; `null` without a boost. `onEnd` is called
 * while the time is over. `clock` tells the time: the server's when known.
 */
export const useBoostCountdown = (id: BoostId | null, endsAt: number | null, onEnd?: () => void, clock: () => number = Date.now) => {
  const [now, setNow] = useState(() => clock())

  useEffect(() => {
    if (id === null || endsAt === null) return undefined

    const timer = window.setInterval(() => setNow(clock()), SECOND_MS)
    return () => window.clearInterval(timer)
  }, [id, endsAt, clock])

  const left = id !== null && endsAt !== null ? boostSecondsLeft(id, endsAt, now) : null

  useEffect(() => {
    if (left === 0) onEnd?.()
  }, [left, onEnd])

  return left
}
