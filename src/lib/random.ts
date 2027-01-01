/** A seeded generator: the same seed draws the same mock data on every load. */
export const createRandom = (seed: number) => {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
  const integer = (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min
  const pick = <T>(items: readonly T[]) => items[integer(0, items.length - 1)] as T
  return { next, integer, pick }
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export const hash = (text: string) => {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}
