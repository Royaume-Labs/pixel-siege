import { describe, expect, it } from "vitest"
import { MOD_EFFECTS, MOD_RARITIES, MODS, modOf, modRarityWeight } from "@/game/data/mods"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"

describe("MODS", () => {
  it("contains the sixteen mods in order", () => {
    expect(MODS.map((mod) => mod.id)).toEqual([
      "fastreload",
      "rapidfire",
      "bigmag",
      "scavenger",
      "siphon",
      "steady",
      "hawk",
      "shieldplus",
      "dashplus",
      "vampire",
      "regen",
      "laststand",
      "hardened",
      "piercing",
      "explosive",
      "overdrive",
    ])
  })

  it("keeps the definitions unchanged", () => {
    expect(MODS).toMatchSnapshot()
  })

  it("gives every mod its numbers once, and a line made of them", () => {
    expect(Object.keys(MOD_EFFECTS)).toEqual(MODS.map(({ id }) => id))
    expectDeeplyFrozen(MOD_EFFECTS)
    // The line of the first level is the number of the first level: the snapshot above pins its every word.
    expect(MODS.find(({ id }) => id === "fastreload")?.desc).toContain(`${Math.round(MOD_EFFECTS.fastreload.share * 100)}%`)
    expect(MODS.find(({ id }) => id === "vampire")?.desc).toContain(`+${MOD_EFFECTS.vampire.heal} PV`)
    // Lucky, which nothing read, is offered no more.
    expect(modOf("lucky")).toBeUndefined()
  })

  it("gives every mod a rarity and a level count", () => {
    expect(MOD_RARITIES.common.levels).toBe(3)
    expect(MOD_RARITIES.rare.levels).toBe(4)
    expect(MOD_RARITIES.epic.levels).toBe(5)
    expect(MOD_RARITIES.legendary.levels).toBe(5)

    for (const mod of MODS) {
      expect(Object.keys(MOD_RARITIES), mod.id).toContain(mod.rarity)
      expect(mod.levels, mod.id).toBeGreaterThanOrEqual(2)
      expect(mod.levels, mod.id).toBeLessThanOrEqual(5)
      expect(mod.id).toMatch(/^[a-z]+$/)
      expect(mod.name).not.toBe("")
      expect(mod.desc).not.toBe("")
      expect(mod.col).toMatch(/^#[0-9a-f]{6}$/)
    }

    expect(MODS.filter(({ rarity }) => rarity === "legendary").map(({ id }) => id)).toEqual(["explosive", "overdrive"])
  })

  it("weighs the rarities from the wave, within the first and last weights", () => {
    expect(modRarityWeight("common", 1)).toBe(62)
    expect(modRarityWeight("legendary", 1)).toBe(1)
    expect(modRarityWeight("common", 200)).toBe(28)
    expect(modRarityWeight("legendary", 200)).toBe(12)
    expect(modRarityWeight("epic", 500)).toBe(24)
    expect(modRarityWeight("rare", 100)).toBeCloseTo(34.975, 2)

    // Common ones fade, the others rise, and never past their last weight.
    for (const rarity of Object.keys(MOD_RARITIES) as (keyof typeof MOD_RARITIES)[]) {
      const [first, last] = MOD_RARITIES[rarity].weight
      const middle = modRarityWeight(rarity, 100)

      expect(Math.min(first, last)).toBeLessThanOrEqual(middle)
      expect(middle).toBeLessThanOrEqual(Math.max(first, last))
    }
  })

  it("is deeply immutable", () => {
    expectDeeplyFrozen(MODS)

    expect(() => {
      MODS[0].desc = "changed"
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      MODS.splice(0, 1)
    }).toThrow(TypeError)
  })
})
