const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR")

/**
 * Formats an integer for French display (thin grouping space, e.g. 12 460).
 */
export const formatNumber = (value: number): string => {
  return NUMBER_FORMAT.format(value)
}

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
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}
