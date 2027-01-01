import { describe, expect, it } from "vitest"

import { WAVES } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { ZOMBIE_ROSTER } from "@/game/data/zombies/roster"
import { SeededRandom, hashSeed } from "@/game/core/rng"
import { composeWave, unlockedVariants } from "@/game/systems/progression/zombie-spawner"

const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.range(0, 1)
}

describe("zombie spawner", () => {
  it("keeps four zombies out of ten on the base one, on every wave", () => {
    const random = stream("share")

    for (let wave = 1; wave <= WAVES.total; wave++) {
      for (const total of [8, 46, 100]) {
        const queue = composeWave(wave, total, random)
        expect(queue).toHaveLength(total)
        const variants = queue.filter((kind) => kind !== "zombie-standard")
        expect(variants).toHaveLength(Math.round(total * 0.6))
      }
    }
  })

  it("only spawns what is unlocked and modelled", () => {
    expect(unlockedVariants(1).map(({ id }) => id)).toEqual(["zombie-runner"])
    expect(unlockedVariants(10).map(({ id }) => id)).toEqual(["zombie-runner", "zombie-screamer", "zombie-fleshy"])
    expect(unlockedVariants(WAVES.total)).toHaveLength(ZOMBIE_ROSTER.length - 1)
  })

  it("sends one gilded body in place of a base one, every 10 waves", () => {
    const random = stream("gold")

    for (const wave of [10, 20, 30]) {
      const queue = composeWave(wave, 40, random)
      expect(queue).toHaveLength(40)
      expect(queue.filter((kind) => kind === GOLD_ZOMBIE_KIND)).toHaveLength(1)
    }

    for (const wave of [9, 11, 19]) {
      const queue = composeWave(wave, 40, random)
      expect(queue).toHaveLength(40)
      expect(queue).not.toContain(GOLD_ZOMBIE_KIND)
    }
  })

  it("has one entry per variant, each with its own wave", () => {
    const ids = ZOMBIE_ROSTER.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    const waves = ZOMBIE_ROSTER.slice(1).map(({ unlockWave }) => unlockWave)
    expect(new Set(waves).size).toBe(waves.length)
  })

  it("is deterministic for a seed", () => {
    expect(composeWave(320, 100, stream("s"))).toEqual(composeWave(320, 100, stream("s")))
  })
})
