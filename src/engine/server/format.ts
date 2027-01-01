/* How a number or a time reads in French, wherever the interface shows one. */
import { BOOSTS, type BoostId } from "@/game/data/boosts"

const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR")
const SECOND_MS = 1000
const SECONDS_OF_HOUR = 3600
const SECONDS_OF_MINUTE = 60

/** Formats an integer for French display (thin grouping space, e.g. 12 460). */
export const formatNumber = (value: number): string => NUMBER_FORMAT.format(value)

/** Formats a number with at most `digits` decimals, as French reads it (e.g. 12,5). */
export const formatDecimal = (value: number, digits: number): string => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(value)

/**
 * Returns `current / max` as a percentage between 0 and 100, for bar widths.
 * A non-positive max yields 0 instead of dividing by zero.
 */
export const toPercent = (current: number, max: number): number => {
  if (max <= 0) return 0

  const ratio = Math.min(Math.max(current / max, 0), 1)
  return ratio * 100
}

/** Seconds as `m:ss`. */
export const formatTime = (seconds: number) => {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / SECONDS_OF_MINUTE)}:${String(whole % SECONDS_OF_MINUTE).padStart(2, "0")}`
}

/**
 * Seconds left to a boost, in whole seconds and never under none, and never
 * above what was bought: the end is the server's and the clock may be ahead.
 */
export const boostSecondsLeft = (id: BoostId, endsAt: number, now: number) =>
  Math.max(0, Math.min(Math.floor((endsAt - now) / SECOND_MS), BOOSTS[id].minutes * SECONDS_OF_MINUTE))

/**
 * A countdown as the player reads it: `1 h 29 min` from an hour, `29 min 59 s`
 * under an hour, `59 s` in the last minute.
 */
export const formatBoostCountdown = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / SECONDS_OF_HOUR)
  const minutes = Math.floor((whole % SECONDS_OF_HOUR) / SECONDS_OF_MINUTE)
  const rest = whole % SECONDS_OF_MINUTE

  if (hours > 0) return `${formatNumber(hours)} h ${formatNumber(minutes)} min`
  if (minutes > 0) return `${formatNumber(minutes)} min ${formatNumber(rest)} s`

  return `${formatNumber(rest)} s`
}

/** The line of a boost running on the HUD and on the home: « XP ×2 · 29 min 59 s ». */
export const boostXpLine = (id: BoostId, seconds: number) => `XP ×${formatNumber(BOOSTS[id].multiplier)} · ${formatBoostCountdown(seconds)}`

/** The state of a boost running: « ACTIF · 29 min 59 s ». */
export const boostActiveLine = (id: BoostId, seconds: number) => `ACTIF · ${formatBoostCountdown(seconds)}`
