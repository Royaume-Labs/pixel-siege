import { describe, expect, it } from "vitest"
import { KING_WAVE, isKingWave } from "@/game/data/boss"
import { ZOMBIES as SHEETS } from "@/game/data/zombies/index"
import { ZOMBIE_FAMILIES as FAMILIES_OF_GAME, ZOMBIE_ROSTER as VARIANTS } from "@/game/data/zombies/roster"
import { WAVES } from "@/game/data/waves"
import { ZOMBIES } from "@/data/bestiary"
import { bestiaryEntries, isDiscovered, portraitOf } from "@/data/bestiary/entries"
import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { isZombieKind, zombieSheet } from "@/data/bestiary/sheet"

/** The sheet the game holds under a kind. */
const sheetOf = (id: string) => Object.entries(SHEETS).find(([kind]) => kind === id)?.[1]

describe("the bestiary catalogue", () => {
  it("gives every zombie of the roster a spec and a family", () => {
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

  it("holds the sheets of every kind the game holds, the king and his tiger included", () => {
    expect(Object.keys(ZOMBIES)).toEqual(Object.keys(SHEETS))
    expect(Object.keys(ZOMBIES)).toHaveLength(VARIANTS.length + KING_WAVE.length)
    expect(sheetOf("zombie-king")?.boss).toBe(true)
    expect(isZombieKind("zombie-king")).toBe(true)
    expect(isZombieKind("zombie-nowhere")).toBe(false)
  })

  it("lists the variants of the game, then the bosses of the king's wave at the wave of the king", () => {
    expect(ZOMBIE_ROSTER.slice(0, VARIANTS.length)).toEqual([...VARIANTS])
    const bosses = ZOMBIE_ROSTER.slice(VARIANTS.length)
    expect(bosses.map((boss) => boss.id)).toEqual(KING_WAVE)
    for (const boss of bosses) {
      expect(boss.family).toBe("royal")
      expect(boss.unlockWave).toBe(WAVES.total)
      expect(isKingWave(boss.unlockWave)).toBe(true)
      expect(boss.name).toBe(sheetOf(boss.id)?.label)
    }
  })

  it("says of each family what the game says of it", () => {
    expect(Object.keys(ZOMBIE_FAMILIES)).toEqual(Object.keys(FAMILIES_OF_GAME))
    for (const [id, family] of Object.entries(ZOMBIE_FAMILIES)) {
      const ofGame = Object.entries(FAMILIES_OF_GAME).find(([key]) => key === id)?.[1]
      expect(family.category, id).toBe(ofGame?.category)
      expect(family.rarity, id).toBe(ofGame?.rarity)
    }
  })
})

describe("a sheet", () => {
  it("figures the base zombie as the game does on the first wave", () => {
    const sheet = zombieSheet("zombie-standard", 1)
    expect(sheet.hpMin).toBe(240)
    expect(sheet.hpMax).toBe(240)
    expect([sheet.damageMin, sheet.damageMax]).toEqual([10, 14])
    expect(sheet.reach).toBeCloseTo(1.36, 5)
    expect(sheet.cooldown).toBeCloseTo(1.15 / 3, 5)
    expect(sheet.attacks[0]?.name).toBe("Griffe droite")
  })

  it("grows with the waves, up to the cap", () => {
    expect(zombieSheet("zombie-runner", 2).hpMax).toBe(Math.round(160 * 1.07))
    expect(zombieSheet("zombie-runner", 500).hpMax).toBe(zombieSheet("zombie-runner", 40).hpMax)
  })
})

describe("the entries", () => {
  const entries = bestiaryEntries({ kills: { "zombie-putrid": 12, "zombie-standard": 300, "zombie-gold": 1 }, bestWave: 10 })

  it("lists the zombies met in the order of the roster, then the others by name", () => {
    expect(entries.filter(isDiscovered).map((entry) => entry.id)).toEqual(["zombie-standard", "zombie-putrid", "zombie-gold"])
    const locked = entries.filter((entry) => !entry.discovered)
    expect(locked).toHaveLength(ZOMBIE_ROSTER.length - 3)
    expect(locked.map((entry) => entry.name)).toEqual(locked.map((entry) => entry.name).toSorted((a, b) => a.localeCompare(b, "fr")))
  })

  it("gives a locked entry a name and nothing else", () => {
    const locked = entries.find((entry) => entry.id === "zombie-abyssal")
    expect(locked).toEqual({ id: "zombie-abyssal", discovered: false, name: "Zombie abyssal", family: "exceptional" })
  })

  it("shows the king once met, with the blows of his sheet and no head to aim at", () => {
    const [king] = bestiaryEntries({ kills: { "zombie-king": 1 }, bestWave: WAVES.total })
    expect(isDiscovered(king)).toBe(true)
    if (!isDiscovered(king)) return
    expect(king).toMatchObject({ id: "zombie-king", name: "Le Roi zombie", family: "royal", kills: 1, weaknesses: [] })
    expect(king.attacks.map((attack) => attack.name)).toContain("Fendoir royal")
    expect(king.category).toBe("Trésor du royaume")
  })

  it("names the shot to the head as the weakness of a body that keeps one", () => {
    const zombie = entries.filter(isDiscovered).find((entry) => entry.id === "zombie-standard")
    expect(zombie?.weaknesses).toEqual(["Tir à la tête : dégâts × 3"])
  })

  it("pays the gilded body up to 500 and the others up to 10", () => {
    const loot = (id: string) => entries.filter(isDiscovered).find((entry) => entry.id === id)?.loot
    expect(loot("zombie-gold")).toEqual({ min: 1, max: 500 })
    expect(loot("zombie-standard")).toEqual({ min: 1, max: 10 })
  })

  it("keeps every gauge between nothing and the worst of the roster", () => {
    const kills = Object.fromEntries(ZOMBIE_ROSTER.map(({ id }) => [id, 1]))
    const shares = bestiaryEntries({ kills, bestWave: WAVES.total })
      .filter(isDiscovered)
      .flatMap((entry) => entry.stats.flatMap((stat) => (stat.gauge ? [stat.share] : [])))
    expect(shares.length).toBeGreaterThan(ZOMBIE_ROSTER.length * 3)
    expect(shares.filter((share) => share < 0 || share > 1)).toEqual([])
  })
})
