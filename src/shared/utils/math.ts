export const clamp = (value: number, min: number, max: number) => {
  return value < min ? min : value > max ? max : value
}

/** A number as JSON keeps it: `null` stands for "unlimited", as JSON has no infinity. */
export const count = (value: number): number | null => {
  return Number.isFinite(value) ? value : null
}

/** Centimetres are enough for what stands still or is shown: unmoved values cost nothing. */
export const round = (value: number): number => {
  return Math.round(value * 100) / 100
}
