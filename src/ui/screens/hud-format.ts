const NUMBER_FORMAT = new Intl.NumberFormat('fr-FR')

/**
 * Formats an integer for French display (thin grouping space, e.g. 12 460).
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value)
}

/**
 * Formats the ammunition counter as `current / reserve`. A zero reserve is
 * shown as `0`, never hidden.
 *
 * @param {number} magazine Rounds left in the magazine.
 * @param {number} reserve Rounds left in reserve.
 * @returns {string}
 */
export function formatAmmo(magazine: number, reserve: number): string {
  return `${formatNumber(magazine)} / ${formatNumber(reserve)}`
}

/**
 * Returns `current / max` as a percentage between 0 and 100, for bar widths.
 * A non-positive max yields 0 instead of dividing by zero.
 *
 * @param {number} current
 * @param {number} max
 * @returns {number}
 */
export function toPercent(current: number, max: number): number {
  if (max <= 0) return 0
  const ratio = Math.min(Math.max(current / max, 0), 1)
  return ratio * 100
}

/**
 * Health bar colour tone, with the legacy HUD thresholds.
 *
 * @param {number} current
 * @param {number} max
 * @returns {'low' | 'mid' | 'high'}
 */
export function getHealthTone(current: number, max: number): 'low' | 'mid' | 'high' {
  const percent = toPercent(current, max)
  if (percent < 30) return 'low'
  if (percent < 60) return 'mid'
  return 'high'
}

/** Seconds as `m:ss`. */
export function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
