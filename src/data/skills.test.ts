import { describe, expect, it } from "vitest"
import { TROPHY_TIERS } from "@/shared/constants/trophies"
import { ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { CAREER } from "@/data/career"
import { SKILL_FAMILIES, SKILL_LEVELS, skillOf } from "@/data/skills"
import { OTHER_TROPHIES, TIER_LABELS, TROPHIES } from "@/data/trophies"
import type { Figures } from "@/types/statistics"

const figures: Figures = { career: CAREER, level: 27, prestige: 0, discovered: 85, skins: 12, pieces: 14 }

describe("the skills", () => {
  it("start at the first level with nothing, and stop at the top", () => {
    expect(skillOf(0)).toMatchObject({ level: 1, next: SKILL_LEVELS[1], share: 0 })
    expect(skillOf(SKILL_LEVELS.at(-1)!)).toMatchObject({ level: SKILL_LEVELS.length, next: null, share: 1 })
  })

  it("never go back as the kills come", () => {
    let last = skillOf(0)
    for (const kills of [100, 499, 500, 501, 1499, 1500, 9000, 40000, 76000]) {
      const now = skillOf(kills)
      expect(now.level).toBeGreaterThanOrEqual(last.level)
      expect(now.share).toBeGreaterThanOrEqual(0)
      expect(now.share).toBeLessThanOrEqual(1)
      last = now
    }
  })

  it("are kept for families the career counts kills for", () => {
    for (const family of SKILL_FAMILIES) expect(CAREER.byFamily[family.id], family.id).toBeTypeOf("number")
  })
})

describe("the trophies", () => {
  it("are named once each, several are earned by the figures of the page, and the platinum waits for every other", () => {
    expect(new Set(TROPHIES.map((trophy) => trophy.id)).size).toBe(TROPHIES.length)
    const earned = TROPHIES.filter((trophy) => trophy.progress(figures) >= trophy.goal)
    expect(earned.length).toBeGreaterThan(5)
    expect(earned.length).toBeLessThan(TROPHIES.length)
    const platinum = TROPHIES.find((trophy) => trophy.tier === "platinum")!
    expect(platinum.goal).toBe(OTHER_TROPHIES.length)
    expect(platinum.progress(figures)).toBe(OTHER_TROPHIES.filter((trophy) => trophy.progress(figures) >= trophy.goal).length)
    const all: Figures = { ...figures, career: { ...CAREER, bestWave: 500, completed: 1 }, discovered: ZOMBIE_ROSTER.length, skins: 30 }
    expect(TROPHIES.every((trophy) => trophy.progress(all) >= trophy.goal)).toBe(true)
  })

  it("make the bestiary trophies follow the size of the roster, and take the names of their tiers from the game", () => {
    const bestiary = TROPHIES.find((trophy) => trophy.id === "bestiary")
    const naturalist = TROPHIES.find((trophy) => trophy.id === "naturalist")
    expect(bestiary?.goal).toBe(ZOMBIE_ROSTER.length)
    expect(naturalist?.goal).toBe(Math.ceil(ZOMBIE_ROSTER.length / 2))
    expect(bestiary?.line).toContain(String(ZOMBIE_ROSTER.length))
    for (const [tier, label] of Object.entries(TIER_LABELS)) {
      expect(label, tier).toBe(TROPHY_TIERS.find((step) => step.id === tier)?.name)
    }
  })

  it("read a figure out of the career alone when the page has nothing else", () => {
    const bare: Figures = { career: CAREER, level: 0, prestige: 0, discovered: 0, skins: 0, pieces: 0 }
    for (const trophy of TROPHIES) expect(trophy.progress(bare), trophy.id).toBeGreaterThanOrEqual(0)
  })
})
