import { describe, expect, it } from "vitest"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { isInPlay } from "@/game/data/kingdom-arms"
import { WEAPONS } from "@/game/data/weapons"

describe("weapon catalogue", () => {
  it("gives every weapon its own name", () => {
    expect(new Set(WEAPONS.map(({ name }) => name)).size).toBe(WEAPONS.length)
  })

  it("holds the weapons of the kingdom and the grenade, nothing else", () => {
    const others = WEAPONS.map(({ id }) => id).filter((id) => !isInPlay(id))
    expect(others).toEqual(["grenade"])
  })

  it("gives each one a usable runtime", () => {
    const registry = createWeaponRegistry()

    for (const { id } of WEAPONS) {
      expect(registry.createInstance(id).id).toBe(id)
    }

    registry.dispose()
  })
})
