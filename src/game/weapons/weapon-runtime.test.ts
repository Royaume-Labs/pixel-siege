import { describe, expect, it } from "vitest"
import { TUNES, tuneCap } from "@/game/data/stations"
import { RARITIES } from "@/game/data/rarities"
import { defineWeapon } from "@/game/weapons/weapon-definition"
import { WeaponRuntime } from "@/game/weapons/weapon-runtime"

function createDefinition(overrides = {}) {
  return defineWeapon({
    id: "test-gun",
    stats: { damage: 26, cooldown: 0.26, mag: 12, ammoMax: 96, reload: 0.95, spread: 0.007, pellets: 1 },
    trigger: { type: "tap" },
    delivery: { type: "hitscan" },
    ...overrides,
  })
}

describe("WeaponRuntime", () => {
  it("validates its creation options", () => {
    const definition = createDefinition()

    expect(() => new WeaponRuntime({})).toThrow(TypeError)
    expect(() => new WeaponRuntime({ definition, rarityIdx: 99 })).toThrow(RangeError)
    expect(() => new WeaponRuntime({ definition, ammoFactor: -1 })).toThrow(RangeError)
    expect(() => new WeaponRuntime({ definition, ammoFactor: Number.NaN })).toThrow(RangeError)
  })

  it("derives its multipliers and capacity from the rarity", () => {
    const definition = createDefinition()
    const common = new WeaponRuntime({ definition, rarityIdx: 0 })
    const epic = new WeaponRuntime({ definition, rarityIdx: 3 })

    expect(common.rarity.id).toBe("common")
    expect(common.damageMul).toBe(1)
    expect(common.magSize).toBe(12)
    expect(common.mag).toBe(12)
    expect(common.ammo).toBe(96)

    expect(epic.rarity.id).toBe("epic")
    expect(epic.damageMul).toBe(RARITIES[3].mul)
    // round(12 * max(1, 1.42 * 0.5 + 0.5)) = round(14.52) = 15
    expect(epic.magSize).toBe(15)
    expect(epic.mag).toBe(15)
    // Rarity does not change the reserve capacity.
    expect(epic.ammo).toBe(96)
  })

  it("applies the bigmag mod and the difficulty ammo factor", () => {
    const definition = createDefinition()
    const runtime = new WeaponRuntime({
      definition,
      rarityIdx: 0,
      ammoFactor: 0.5,
      mods: ["bigmag"],
    })

    // round(12 * 1.4) = 17, round(96 * 0.5 * 1.4) = 67, round(96 * 1.4) = 134
    expect(runtime.magSize).toBe(17)
    expect(runtime.mag).toBe(17)
    expect(runtime.ammoMax).toBe(134)
    expect(runtime.ammo).toBe(67)
    expect(runtime.initialAmmo).toBe(67)
    expect(runtime.addAmmo(1000)).toBe(67)
    expect(runtime.ammo).toBe(134)
  })

  it("keeps infinite stores for a melee definition", () => {
    const definition = createDefinition({
      stats: { damage: 95, cooldown: 0.5, mag: Infinity, ammoMax: Infinity },
    })
    const runtime = new WeaponRuntime({
      definition,
      mods: ["bigmag"],
    })

    expect(runtime.magSize).toBe(Infinity)
    expect(runtime.mag).toBe(Infinity)
    expect(runtime.ammo).toBe(Infinity)
    expect(runtime.consumeRound()).toBe(Infinity)
    expect(runtime.refillDuplicateAmmo()).toBe(0)
    expect(runtime.addAmmo(10)).toBe(0)
  })

  it("consumes rounds down to zero", () => {
    const runtime = new WeaponRuntime({ definition: createDefinition() })

    expect(runtime.consumeRound()).toBe(11)
    runtime.mag = 1
    expect(runtime.consumeRound()).toBe(0)
  })

  it("only raises the rarity on upgrade", () => {
    const runtime = new WeaponRuntime({ definition: createDefinition(), rarityIdx: 2 })

    expect(runtime.upgradeRarity(1)).toBe(false)
    expect(runtime.rarity.id).toBe("rare")

    expect(runtime.upgradeRarity(4)).toBe(true)
    expect(runtime.rarity.id).toBe("legendary")
    expect(runtime.damageMul).toBe(RARITIES[4].mul)
    // Only the multiplier, not the magazine.
    expect(runtime.magSize).toBe(14)
    expect(runtime.mag).toBe(14)
    expect(() => runtime.upgradeRarity(9)).toThrow(RangeError)
  })

  it("refills duplicate ammunition at 35% of the reserve capacity", () => {
    const runtime = new WeaponRuntime({ definition: createDefinition() })
    runtime.ammo = 0

    expect(runtime.refillDuplicateAmmo()).toBe(34)
    expect(runtime.ammo).toBe(34)

    runtime.ammo = 90
    expect(runtime.refillDuplicateAmmo()).toBe(6)
    expect(runtime.ammo).toBe(96)
    expect(runtime.refillDuplicateAmmo()).toBe(0)
  })

  it("adds ammunition up to the reserve capacity", () => {
    const runtime = new WeaponRuntime({ definition: createDefinition() })
    runtime.ammo = 50

    expect(runtime.addAmmo(20)).toBe(20)
    expect(runtime.ammo).toBe(70)
    expect(runtime.addAmmo(1000)).toBe(26)
    expect(runtime.ammo).toBe(96)
    expect(() => runtime.addAmmo(-1)).toThrow(RangeError)
    expect(() => runtime.addAmmo(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })

  it("tunes a characteristic up to the cap of its rarity", () => {
    const common = new WeaponRuntime({ definition: createDefinition(), rarityIdx: 0 })
    const epic = new WeaponRuntime({ definition: createDefinition(), rarityIdx: 3 })

    expect([0, 1, 2, 3, 4].map(tuneCap)).toEqual([1, 2, 3, 4, 4])

    expect(common.tune("damage", [])).toBe(true)
    expect(common.tunes).toEqual({ damage: 1 })
    // One level is all a common weapon reaches.
    expect(common.tune("damage", [])).toBe(false)
    expect(common.tunes).toEqual({ damage: 1 })

    for (let level = 1; level <= 4; level++) expect(epic.tune("rate", [])).toBe(true)

    expect(epic.tunes).toEqual({ rate: 4 })
    expect(epic.tune("rate", [])).toBe(false)

    // A tune on the magazine fills it again.
    expect(common.tune("magazine", [])).toBe(true)
    expect(common.magSize).toBe(Math.round(12 * (1 + TUNES.magazine.step)))
    expect(common.mag).toBe(common.magSize)
  })

  it("computes the shot cooldown and reload duration after the mods", () => {
    const runtime = new WeaponRuntime({
      definition: createDefinition(),
      mods: ["rapidfire", "fastreload"],
    })

    expect(runtime.shotCooldown([])).toBe(0.26)
    expect(runtime.shotCooldown(["rapidfire"])).toBeCloseTo(0.26 / 1.18)
    expect(runtime.reloadDuration([])).toBe(0.95)
    expect(runtime.reloadDuration(["fastreload"])).toBeCloseTo(0.95 * 0.65)
  })

  it("resets to a fresh instance state and keeps trigger state per instance", () => {
    const definition = createDefinition()
    const first = new WeaponRuntime({ definition })
    const second = new WeaponRuntime({ definition })

    first.consumeRound()
    first.triggerState.remaining = 2
    expect(second.triggerState).toEqual({})
    expect(second.mag).toBe(12)

    first.reset()
    expect(first.mag).toBe(12)
    expect(first.ammo).toBe(96)
    expect(first.triggerState).toEqual({})
  })

  it("resolves a rarity identifier to its index", () => {
    expect(WeaponRuntime.rarityIndex("common")).toBe(0)
    expect(WeaponRuntime.rarityIndex("legendary")).toBe(4)
    expect(() => WeaponRuntime.rarityIndex("mythic")).toThrow(RangeError)
  })
})
