import { describe, expect, it } from "vitest"
import { purchasePrice, secondChancePrice, upgradePrice, waveReward, weaponPrice } from "@/game/data/pricing"

describe("pricing", () => {
  it("rises with the rarity and the type of weapon", () => {
    const rifle = { id: "rifle", rarity: 0 }
    expect(weaponPrice(rifle, 9)).toBe(200)
    expect(weaponPrice({ ...rifle, rarity: 2 }, 9)).toBe(400)
    expect(weaponPrice({ id: "rocket", rarity: 0 }, 9)).toBe(340)
    expect(upgradePrice(rifle, 9)).toBe(110)
  })

  it("rises with each boss and stops at twice the first price", () => {
    const rifle = { id: "rifle", rarity: 0 }
    expect(weaponPrice(rifle, 19)).toBe(220)
    expect(weaponPrice(rifle, 109)).toBe(400)
    expect(weaponPrice(rifle, 499)).toBe(400)
    expect(weaponPrice({ id: "rocket", rarity: 4 }, 499)).toBe(2720)
  })
})

describe("the stations of the kingdom", () => {
  const common = { id: "rifle", rarity: 0 }
  const legendary = { id: "rifle", rarity: 4 }

  it("sell supplies dearer as the waves go", () => {
    expect(purchasePrice("grenade", 3)).toBe(30)
    expect(purchasePrice("medkit", 400)).toBe(160)
    // A wave pays 100 ROY and the loot: its supplies must be within reach.
    expect(purchasePrice("ammo", 1)! + purchasePrice("medkit", 1)! + purchasePrice("grenade", 1)!).toBeLessThanOrEqual(150)
  })

  it("price weapons, tunes and rarity by the weapon and the wave", () => {
    expect(purchasePrice("armory", 3, common)).toBe(200)
    expect(purchasePrice("tune-magazine", 3, common)).toBe(150)
    expect(purchasePrice("tune-magazine", 3, legendary)).toBe(600)
    expect(purchasePrice("tune-magazine", 400, legendary)).toBe(1200)
    expect(purchasePrice("forge", 3, common)).toBe(110)
    expect(purchasePrice("forge", 3, legendary)).toBeNull()
    expect(purchasePrice("tune-magazine", 3)).toBeNull()
    expect(purchasePrice("tune-luck", 3, common)).toBeNull()
    expect(purchasePrice("tune-crit", 3, common)).toBe(150)
    expect(purchasePrice("tune-crit", 3, legendary)).toBe(600)
    // The pierce tune sells as dear as the damage and the critical ones.
    expect(purchasePrice("tune-pierce", 3, common)).toBe(150)
    expect(purchasePrice("tune-pierce", 3, legendary)).toBe(600)
  })

  it("price a second chance without a weapon: cheap early, out of reach late", () => {
    expect(purchasePrice("second-chance", 3)).toBe(120)
    expect(purchasePrice("second-chance", 3, common)).toBe(120)
    expect(secondChancePrice(1)).toBe(110)
    expect(secondChancePrice(11)).toBe(210)
    expect(secondChancePrice(101)).toBe(2120)
    // Past the daily cap from about wave 500: a life there costs a console.
    expect(secondChancePrice(499)).toBeGreaterThan(15000)
    expect(secondChancePrice(1)).toBeLessThan(secondChancePrice(499))
  })
})

describe("the pay of a wave", () => {
  it("stays at 100 for the first ten waves, then rises gently to 350", () => {
    expect(waveReward(1)).toBe(100)
    expect(waveReward(10)).toBe(109)
    expect(waveReward(50)).toBe(141)
    expect(waveReward(100)).toBe(171)
    expect(waveReward(250)).toBe(245)
    expect(waveReward(500)).toBe(350)
  })

  it("never goes down from one wave to the next", () => {
    let previous = 0

    for (let wave = 1; wave <= 500; wave++) {
      expect(waveReward(wave)).toBeGreaterThanOrEqual(previous)
      previous = waveReward(wave)
    }
  })
})
