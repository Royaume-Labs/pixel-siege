import { describe, expect, it } from "vitest"
import { SLOT_LEVELS as SLOTS_OF_GAME } from "@/shared/constants/classes"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { ARMS } from "@/data/shop/arms"
import { CLASSES, SLOT_LEVELS } from "@/data/classes"

describe("the classes", () => {
  it("open their slots at the levels the server refuses them before", () => {
    expect(SLOT_LEVELS).toEqual(SLOTS_OF_GAME)
    expect(SLOT_LEVELS).toEqual([0, 10, 20])
    expect(CLASSES.map(({ slot }) => slot)).toEqual([1, 2, 3])
  })

  it("hold weapons a run can give, named as the kingdom names them", () => {
    for (const kit of CLASSES) {
      for (const weapon of [kit.main, kit.side]) {
        expect(
          ARMS.some((arm) => arm.id === weapon.id),
          weapon.id,
        ).toBe(true)
        expect(weapon.name, weapon.id).toBe(KINGDOM_ARMS[weapon.id]?.name)
      }
    }
  })
})
