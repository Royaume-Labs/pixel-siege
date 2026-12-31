/* Seeded draws of the scenery: the same for everybody. */
import { SeededRandom } from "@/game/core/rng"

export interface Draws {
  (): number
  range(min: number, max: number): number
  int(min: number, max: number): number
  pick<T>(list: readonly T[]): T
}

export const draws = (seed: number): Draws => {
  const rng = new SeededRandom(seed >>> 0)
  const next = () => rng.next()
  const range = (min: number, max: number) => min + next() * (max - min)
  return Object.assign(next, {
    range,
    int: (min: number, max: number) => Math.floor(range(min, max + 1)),
    pick: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!,
  })
}
