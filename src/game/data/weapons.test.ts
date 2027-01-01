import { describe, expect, it } from "vitest"
import { ARSENAL } from "@/game/data/arsenal"
import { WEAPONS } from "@/game/data/weapons"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"

describe("WEAPONS", () => {
  it("lists the base weapons, the grenade, then the catalogue", () => {
    expect(WEAPONS.map((weapon) => weapon.id)).toEqual([
      "pistol",
      "smg",
      "shotgun",
      "rifle",
      "sniper",
      "railgun",
      "rocket",
      "tesla",
      "axe",
      "grenade",
      ...ARSENAL.map(({ id }) => id),
    ])
  })

  it("keeps the definitions unchanged", () => {
    expect(WEAPONS).toMatchSnapshot()
  })

  it("keeps the weapon-specific nested configurations", () => {
    const byId = Object.fromEntries(WEAPONS.map((weapon) => [weapon.id, weapon]))

    expect(byId.rocket.rocket).toEqual({ speed: 34, radius: 5.5, dmg: 150 })
    expect(byId.tesla.tesla).toEqual({ range: 11, chain: 4 })
    expect(byId.axe.melee).toEqual({ range: 2.6, arc: 1.3, knock: 5 })
  })

  it("keeps the rebalanced blades", () => {
    const byId = Object.fromEntries(WEAPONS.map((weapon) => [weapon.id, weapon]))

    expect(byId.axe).toMatchObject({
      dmg: 35,
      cd: 0.65,
      melee: { range: 2.6, knock: 5 },
    })
    expect(byId.machette).toMatchObject({ dmg: 38, cd: 0.7 })
    expect(byId.katana).toMatchObject({ dmg: 55, cd: 0.75 })
    expect(byId["battle-axe"]).toMatchObject({ dmg: 70, cd: 1.1 })
  })

  it("keeps the infinite melee ammunition as Infinity", () => {
    const axe = WEAPONS.find((weapon) => weapon.id === "axe")

    expect(axe!.mag).toBe(Number.POSITIVE_INFINITY)
    expect(axe!.ammoMax).toBe(Number.POSITIVE_INFINITY)
  })

  it("is deeply immutable", () => {
    expectDeeplyFrozen(WEAPONS)

    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      WEAPONS.pop()
    }).toThrow(TypeError)
    expect(() => {
      WEAPONS[0].dmg = 999
    }).toThrow(TypeError)

    const rocket = WEAPONS.find((weapon) => weapon.id === "rocket")
    expect(() => {
      rocket!.rocket!.radius = 1
    }).toThrow(TypeError)
  })
})
