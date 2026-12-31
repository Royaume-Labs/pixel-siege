import { describe, expect, it } from "vitest"
import { RARITIES } from "@/game/data/rarities"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"

describe("RARITIES", () => {
  it("contains the five rarities in order", () => {
    expect(RARITIES.map((rarity) => rarity.id)).toEqual(["common", "uncommon", "rare", "epic", "legendary"])
  })

  it("keeps the definitions unchanged", () => {
    expect(RARITIES).toMatchSnapshot()
  })

  it("is deeply immutable", () => {
    expectDeeplyFrozen(RARITIES)

    expect(() => {
      RARITIES[0].mul = 10
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      RARITIES[0].idx = 0
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      RARITIES.push(RARITIES[0])
    }).toThrow(TypeError)
  })
})
