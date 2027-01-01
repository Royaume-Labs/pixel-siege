import { describe, expect, it } from "vitest"
import { secondChancePrice as priced } from "@/game/data/pricing"
import { CHANCE_SECONDS, secondChancePrice } from "@/data/second-chance"

describe("the second chance", () => {
  it("gives a player down twenty seconds", () => {
    expect(CHANCE_SECONDS).toBe(20)
  })

  it("costs what the game charges, to the ten ROY: a hundred and ten on the first wave, and climbs with the wave", () => {
    // The game's own rule decides: the interface never rounds a price of its own.
    expect(secondChancePrice(1)).toBe(priced(1))
    expect(secondChancePrice(1)).toBe(110)
    expect(secondChancePrice(11)).toBe(210)
    expect(secondChancePrice(0)).toBe(110)
    for (let wave = 1; wave < 500; wave++) expect(secondChancePrice(wave + 1), `wave ${wave}`).toBeGreaterThanOrEqual(secondChancePrice(wave))
  })
})
