const FNV_OFFSET_BASIS = 2166136261
const FNV_PRIME = 16777619
const MULBERRY_INCREMENT = 0x6d2b79f5
const UINT32_RANGE = 4294967296

/** Hash a string to an unsigned 32-bit seed with FNV-1a. */
export const hashSeed = (value: string): number => {
  let hash = FNV_OFFSET_BASIS >>> 0

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, FNV_PRIME)
  }

  return hash >>> 0
}

/** The draw that follows `state`, which it leaves behind it. */
const step = (state: number) => {
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE
}

/** Create a mulberry32 generator returning floats in [0, 1). */
export const mulberry32 = (seed: number): (() => number) => {
  let state = seed
  return function next() {
    state = (state + MULBERRY_INCREMENT) | 0
    return step(state)
  }
}

/**
 * Deterministic random generator, fed with a number (use `hashSeed` for a
 * string). Two runs of the same seed draw the same values in the same order.
 */
export class SeededRandom {
  #state: number

  constructor(seed: number = 0) {
    this.#state = seed >>> 0
  }

  /** Where the stream stands: a save keeps it, for the run to go on with the same draws. */
  get state() {
    return this.#state >>> 0
  }

  set state(state: number) {
    if (!Number.isInteger(state)) {
      throw new RangeError(`The state of a stream is a whole number: "${state}"`)
    }

    this.#state = state | 0
  }

  /**
   * Draw the next float in [0, 1).
   */
  next = (): number => {
    this.#state = (this.#state + MULBERRY_INCREMENT) | 0
    return step(this.#state)
  }

  /**
   * Draw an integer in [min, max], both inclusive.
   */
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  /**
   * Draw one element of the array.
   */
  pick<T>(array: readonly T[]): T {
    return array[Math.floor(this.next() * array.length)]
  }

  /**
   * Return true when the next draw is strictly below the probability.
   */
  chance(probability: number): boolean {
    return this.next() < probability
  }

  /**
   * Draw a float in [min, max).
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }

  /**
   * Return a shuffled copy of the array using Fisher-Yates draws, leaving the
   * input untouched.
   */
  shuffle<T>(array: readonly T[]): T[] {
    const shuffled = array.slice()

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      const current = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = current
    }

    return shuffled
  }
}
