import { describe, expect, it } from "vitest"
import { ZOMBIES } from "@/data/bestiary"
import { bestiaryEntries, isDiscovered, portraitOf } from "@/data/bestiary/entries"
import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { zombieSheet } from "@/data/bestiary/sheet"

describe("the bestiary catalogue", () => {
  it("gives every zombie of the roster a spec and a family", () => {
    expect(ZOMBIE_ROSTER).toHaveLength(85)
    for (const entry of ZOMBIE_ROSTER) {
      expect(ZOMBIES[entry.id], entry.id).toBeDefined()
      expect(ZOMBIE_FAMILIES[entry.family], entry.id).toBeDefined()
    }
  })

  it("keeps one id per zombie and one portrait per id", () => {
    const ids = ZOMBIE_ROSTER.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(portraitOf("zombie-runner")).toBe("/assets/bestiary/zombie-runner.webp")
  })
})

describe("a sheet", () => {
  it("figures the base zombie as the game does on the first wave", () => {
    const sheet = zombieSheet(ZOMBIES["zombie-standard"] as NonNullable<(typeof ZOMBIES)[string]>, 1)
    expect(sheet.hpMin).toBe(240)
    expect(sheet.hpMax).toBe(240)
    expect([sheet.damageMin, sheet.damageMax]).toEqual([10, 14])
    expect(sheet.reach).toBeCloseTo(1.36, 5)
    expect(sheet.cooldown).toBeCloseTo(1.15 / 3, 5)
    expect(sheet.attacks[0]?.name).toBe("Griffe droite")
  })

  it("grows with the waves, up to the cap", () => {
    const runner = ZOMBIES["zombie-runner"] as NonNullable<(typeof ZOMBIES)[string]>
    expect(zombieSheet(runner, 2).hpMax).toBe(Math.round(160 * 1.07))
    expect(zombieSheet(runner, 500).hpMax).toBe(zombieSheet(runner, 40).hpMax)
  })
})

describe("the entries", () => {
  const entries = bestiaryEntries({
    kills: { "zombie-putrid": 12, "zombie-standard": 300, "zombie-gold": 1 },
    bestWave: 10,
  })

  it("lists the zombies met in the order of the roster, then the others by name", () => {
    expect(entries.filter(isDiscovered).map((entry) => entry.id)).toEqual(["zombie-standard", "zombie-putrid", "zombie-gold"])
    const locked = entries.filter((entry) => !entry.discovered)
    expect(locked).toHaveLength(82)
    expect(locked.map((entry) => entry.name)).toEqual(locked.map((entry) => entry.name).toSorted((a, b) => a.localeCompare(b, "fr")))
  })

  it("gives a locked entry a name and nothing else", () => {
    const locked = entries.find((entry) => entry.id === "zombie-abyssal")
    expect(locked).toEqual({ id: "zombie-abyssal", discovered: false, name: "Zombie abyssal", family: "exceptional" })
  })

  it("pays the gilded body up to 500 and the others up to 10", () => {
    const loot = (id: string) => entries.filter(isDiscovered).find((entry) => entry.id === id)?.loot
    expect(loot("zombie-gold")).toEqual({ min: 1, max: 500 })
    expect(loot("zombie-standard")).toEqual({ min: 1, max: 10 })
  })

  it("keeps every gauge between nothing and the worst of the roster", () => {
    for (const entry of entries.filter(isDiscovered)) {
      for (const stat of entry.stats) {
        if (stat.gauge) expect(stat.share, `${entry.id} · ${stat.label}`).toBeGreaterThanOrEqual(0)
        if (stat.gauge) expect(stat.share, `${entry.id} · ${stat.label}`).toBeLessThanOrEqual(1)
      }
    }
  })
})
