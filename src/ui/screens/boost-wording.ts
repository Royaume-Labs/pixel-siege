/* The time left of a boost, counted down from what was bought, and how it reads. */
import { BOOSTS, type BoostId } from "@/game/data/boosts"
import { formatNumber } from "@/ui/screens/hud-format"

const SECOND_MS = 1000

/**
 * Seconds left to a boost, in whole seconds and never under none, and never
 * above what was bought: the end is the server's and the clock may be ahead.
 */
export const boostSecondsLeft = (id: BoostId, endsAt: number, now: number) =>
  Math.max(0, Math.min(Math.floor((endsAt - now) / SECOND_MS), BOOSTS[id].minutes * 60))

/**
 * A countdown as the player reads it: `1 h 29 min` from an hour, `29 min 59 s`
 * under an hour, `59 s` in the last minute.
 */
export const formatBoostCountdown = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const rest = whole % 60
  const n = formatNumber

  if (hours > 0) return `${n(hours)} h ${n(minutes)} min`
  if (minutes > 0) return `${n(minutes)} min ${n(rest)} s`

  return `${n(rest)} s`
}

/** The line of a boost running on the HUD and on the home: « XP ×2 · 29 min 59 s ». */
export const boostXpLine = (id: BoostId, seconds: number) => `XP ×${formatNumber(BOOSTS[id].multiplier)} · ${formatBoostCountdown(seconds)}`

/** The state of a boost running: « ACTIF · 29 min 59 s ». */
export const boostActiveLine = (id: BoostId, seconds: number) => `ACTIF · ${formatBoostCountdown(seconds)}`
