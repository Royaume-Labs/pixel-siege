const FNV_OFFSET_BASIS = 2166136261
const FNV_PRIME = 16777619
const MULBERRY_INCREMENT = 0x6d2b79f5
const UINT32_RANGE = 4294967296

/**
 * Hash a string to an unsigned 32-bit seed with FNV-1a.
 * Mirrors the legacy `hashSeed(str)` implementation.
 *
 * @param {string} value
 * @returns {number}
 */
export function hashSeed(value: string): number {
  let hash = FNV_OFFSET_BASIS >>> 0
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, FNV_PRIME)
  }
  return hash >>> 0
}

/**
 * Create a mulberry32 generator returning floats in [0, 1).
 * Mirrors the legacy `mulberry32(a)` implementation bit for bit.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function mulberry32(seed: number): () => number {
  let state = seed
  return function next() {
    state = (state + MULBERRY_INCREMENT) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE
  }
}

/**
 * Deterministic random generator with the legacy `makeRng` API.
 *
 * The seed is normalized with `>>> 0` exactly like the legacy factory, so a
 * run must pass numeric seeds (use `hashSeed` for strings). The draw order of
 * every method is part of the world-generation contract: do not change it.
 */
export class SeededRandom {
  #generator

  /**
   * @param {number} seed
   */
  constructor(seed: number = 0) {
    this.#generator = mulberry32(seed >>> 0)
  }

  /**
   * Draw the next float in [0, 1).
   *
   * @returns {number}
   */
  next = (): number => this.#generator()

  /**
   * Draw an integer in [min, max], both inclusive.
   *
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  /**
   * Draw one element of the array.
   *
   * @template T
   * @param {T[]} array
   * @returns {T}
   */
  pick<T>(array: T[]): T {
    return array[Math.floor(this.next() * array.length)]
  }

  /**
   * Return true when the next draw is strictly below the probability.
   *
   * @param {number} probability
   * @returns {boolean}
   */
  chance(probability: number): boolean {
    return this.next() < probability
  }

  /**
   * Draw a float in [min, max).
   *
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }

  /**
   * Return a shuffled copy of the array using Fisher-Yates draws, leaving the
   * input untouched.
   *
   * @template T
   * @param {T[]} array
   * @returns {T[]}
   */
  shuffle<T>(array: T[]): T[] {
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
