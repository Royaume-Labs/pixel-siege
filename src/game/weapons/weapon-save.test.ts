import { describe, expect, it } from "vitest"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { savedWeapon, weaponBack } from "@/game/weapons/weapon-save"

const registry = createWeaponRegistry()
const MODS: readonly string[] = []

describe("a weapon with attachments", () => {
  it("fights with its levels and what its attachments add, and keeps its levels as they were bought", () => {
    const rifle = registry.createInstance("rifle", { rarityIdx: 0, mods: MODS })
    rifle.tunes = { damage: 1 }
    rifle.attachments = { muzzle: "suppressor", magazine: "drum-magazine", sight: "scope-x2", side: "laser" }

    // A level of damage bought, two taken off: one under the base. Two of precision gained, three of magazine, two of reload lost, a level of cadence lost and one gained.
    expect(rifle.effective).toEqual({ damage: -1, accuracy: 3, magazine: 3, reload: -2, rate: 0 })
    expect(rifle.tunes).toEqual({ damage: 1 })
    expect(rifle.magazine(MODS)).toBe(Math.round(30 * (1 + 3 * 0.17)))
    expect(rifle.reloadDuration(MODS)).toBeCloseTo(1.2 * (1 + 2 * 0.08))
    expect(rifle.shotCooldown(MODS)).toBeCloseTo(0.112)
    // What a level more would give is asked of the levels as they are, not of the whole.
    expect(rifle.magazine(MODS, { ...rifle.tunes, magazine: 1 })).toBe(Math.round(30 * 1.17))

    // The same object as long as nothing changed: nothing is merged in the loop.
    expect(rifle.effective).toBe(rifle.effective)
    rifle.tunes = { damage: 2 }
    expect(rifle.effective).toEqual({ damage: 0, accuracy: 3, magazine: 3, reload: -2, rate: 0 })
    rifle.attachments = {}
    expect(rifle.effective).toEqual({ damage: 2 })

    // Nothing mounted: the levels alone, the very object.
    expect(rifle.effective).toBe(rifle.tunes)
  })

  it("is saved with them and comes back with them, as the ground and a save keep it", () => {
    const pistol = registry.createInstance("pistol", { rarityIdx: 1, mods: MODS })
    pistol.tunes = { damage: 1 }
    pistol.attachments = { muzzle: "compensator" }
    pistol.magSize = pistol.magazine(MODS)

    const saved = savedWeapon(pistol)
    expect(saved.attachments).toEqual({ muzzle: "compensator" })
    expect(saved.tunes).toEqual({ damage: 1 })

    const back = weaponBack(registry, saved, MODS)!
    expect(back.attachments).toEqual({ muzzle: "compensator" })
    expect(back.magSize).toBe(pistol.magSize)
    expect(back.effective).toEqual({ damage: 1, accuracy: 1, reload: -1 })

    // Nothing mounted is left out of a save, as the saves of before the attachments were written.
    const bare = registry.createInstance("axe", { mods: MODS })
    expect(savedWeapon(bare)).not.toHaveProperty("attachments")
    expect(weaponBack(registry, savedWeapon(bare), MODS)!.attachments).toEqual({})
    expect(weaponBack(registry, { id: "axe", rarity: 0, mag: null, ammo: null }, MODS)!.attachments).toEqual({})

    // An attachment the game no longer has is not mounted back.
    const gone = weaponBack(
      registry,
      {
        ...saved,
        attachments: { muzzle: "gone", side: "laser" },
      },
      MODS,
    )!
    expect(gone.attachments).toEqual({ side: "laser" })
  })
})
