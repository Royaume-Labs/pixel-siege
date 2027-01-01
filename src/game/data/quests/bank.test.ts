import { describe, expect, it } from "vitest"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { PRESTIGE_LEVELS, difficultiesAt, tunesAt } from "@/game/data/progression"
import { FAMILIES, QUESTS_BY_ID, QUEST_BANK, QUEST_BANK_FLOOR, QUEST_MODELS, QUEST_WEAPONS, QUEST_ZOMBIES, WEAPON_FAMILY } from "@/game/data/quests/bank"
import { QUEST_TIERS, questGoal, questPaysRoy, questReward, questRoy } from "@/game/data/quests/quests"
import { questLabel } from "@/game/data/quests/wording"
import { TUNE_LEVELS, TUNES, tuneCap } from "@/game/data/stations"
import { WAVES, zombiesInWave } from "@/game/data/waves"
import { isBoss } from "@/game/data/boss"
import { ZOMBIES } from "@/game/data/zombies/index"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { ZOMBIE_ROSTER } from "@/game/data/zombies/roster"
import { ZONE_KINDS, type ZoneKind } from "@/shared/types/telemetry"
import { PLAY } from "@/game/world/royaume/config"
import { zoneAt } from "@/game/world/royaume/zones"

const WAVES_TRIED = [1, 2, 10, 30, 100, 250, 499]

describe("the bank of the quests", () => {
  it("is generated, and never passes under its floor", { timeout: 120_000 }, () => {
    expect(QUEST_BANK.length).toBeGreaterThanOrEqual(QUEST_BANK_FLOOR)

    const kinds = new Set(QUEST_BANK.map(({ kind }) => kind))

    expect(kinds.size, [...kinds].join(", ")).toBe(5)
  })

  it("counts each model as the product of its conditions", { timeout: 120_000 }, () => {
    const weapons = QUEST_WEAPONS.length
    const kinds = QUEST_ZOMBIES.length - 1
    const zones = ZONE_KINDS.length
    const families = Object.keys(FAMILIES).length
    const difficulties = Object.keys(DIFFICULTIES).length
    const stats = Object.keys(TUNES).length

    expect(QUEST_MODELS["kills-zombie-weapon-zone"]).toHaveLength(kinds * weapons * zones)
    expect(QUEST_MODELS["kills-zombie-weapon"]).toHaveLength(kinds * weapons)
    expect(QUEST_MODELS["kills-zombie"]).toHaveLength(kinds + 1)
    expect(QUEST_MODELS["kills-weapon-zone"]).toHaveLength(weapons * zones)
    expect(QUEST_MODELS["kills-weapon"]).toHaveLength(weapons)
    expect(QUEST_MODELS["critical-family"]).toHaveLength(families)
    expect(QUEST_MODELS["critical-family-zone"]).toHaveLength(families * zones)
    expect(QUEST_MODELS["wave-family"]).toHaveLength(families * difficulties)
    expect(QUEST_MODELS["wave-tuned"]).toHaveLength(stats * difficulties)
    expect(QUEST_MODELS["tune-level"]).toHaveLength(stats * TUNE_LEVELS)
  })

  it("names every quest once, in English", { timeout: 120_000 }, () => {
    const ids = QUEST_BANK.map(({ id }) => id)

    expect(new Set(ids).size).toBe(ids.length)

    for (const id of ids) expect(id).toMatch(/^[a-z0-9:-]+$/)
  })

  it("asks only for what the game holds", { timeout: 60_000 }, () => {
    // Every quarter of the map, read every ten metres over the whole playable square.
    const quarters = new Set<ZoneKind>()

    for (let x = -PLAY; x < PLAY; x += 10) for (let z = -PLAY; z < PLAY; z += 10) quarters.add(zoneAt(x, z).kind)

    for (const kind of ZONE_KINDS) expect(quarters.has(kind) || kind === "town" || kind === "forest", kind).toBe(true)

    for (const weapon of Object.keys(KINGDOM_ARMS)) expect(WEAPON_FAMILY[weapon], weapon).toBeDefined()

    for (const family of Object.values(FAMILIES)) expect(family.length, "a family with no weapon").toBeGreaterThan(0)

    for (const kind of QUEST_ZOMBIES) {
      expect(Object.hasOwn(ZOMBIES, kind), kind).toBe(true)
      expect(ZOMBIE_ROSTER.find(({ id }) => id === kind)?.unlockWave ?? WAVES.total + 1, kind).toBeLessThanOrEqual(WAVES.total)
    }

    expect(QUEST_ZOMBIES.some(isBoss)).toBe(false)
    expect(QUEST_ZOMBIES).toContain(GOLD_ZOMBIE_KIND)

    const openEverything = PRESTIGE_LEVELS

    for (const { id, zombie, weapon, zone, difficulty, stat, level, tiers } of QUEST_BANK) {
      expect(tiers.length, id).toBeGreaterThan(0)

      for (const tier of tiers) expect(QUEST_TIERS, id).toContain(tier)

      if (zombie) expect(QUEST_ZOMBIES, id).toContain(zombie)
      if (weapon) expect(KINGDOM_ARMS, id).toHaveProperty(weapon)
      if (zone) expect(ZONE_KINDS, id).toContain(zone)
      if (difficulty) expect(difficultiesAt(openEverything), id).toContain(difficulty)
      if (stat) expect(tunesAt(openEverything), id).toContain(stat)
      if (level) expect(level, id).toBeLessThanOrEqual(tuneCap(4))
    }
  })
})

describe("the goal and the reward of a quest", () => {
  it("ask for a number of the player's waves, never more than the waves hold, never nothing", { timeout: 60_000 }, () => {
    for (const quest of QUEST_BANK) {
      for (const tier of quest.tiers) {
        for (const wave of WAVES_TRIED) {
          const goal = questGoal(quest, tier, wave)
          const waves = { easy: 1, medium: 2, hard: 3 }[tier]

          expect(Number.isInteger(goal), quest.id).toBe(true)
          expect(goal, `${quest.id} at wave ${wave}`).toBeGreaterThanOrEqual(1)
          if (quest.kind === "tune-level") expect(goal, quest.id).toBe(quest.level)
          else if (quest.kind === "wave-family" || quest.kind === "wave-tuned" || quest.zombie === GOLD_ZOMBIE_KIND) expect(goal, quest.id).toBe(waves)
          else {
            expect(goal, quest.id).toBeLessThanOrEqual(waves * zombiesInWave(wave))
            expect(goal % 5 === 0, quest.id).toBe(true)
          }
        }
      }
    }
  })

  it("pays by tier, double for a critical kill, the price of a medium quest for a tune", { timeout: 120_000 }, () => {
    const pay = (id: string, tier: "easy" | "medium" | "hard") => questReward(QUESTS_BY_ID.get(id)!, tier)

    expect(pay("kills:zombie-standard:rifle:cathedral", "easy")).toEqual({ xp: 150, roy: 100 })
    expect(pay("kills:zombie-standard:rifle:town", "medium")).toEqual({ xp: 400, roy: 250 })
    expect(pay("kills:zombie-standard:rifle:castle", "hard")).toEqual({ xp: 800, roy: 500 })
    expect(pay("kills:zombie-standard:rifle:town", "easy")).toEqual({ xp: 150, roy: 0 })
  })

  it("give ROY to about three of every ten quests, by a rule that never moves", { timeout: 120_000 }, () => {
    const atTiers = QUEST_BANK.flatMap((quest) => quest.tiers.map((tier) => ({ quest, tier })))
    const paying = atTiers.filter(({ quest, tier }) => questPaysRoy(quest, tier))

    const share = paying.length / atTiers.length
    const byTier = (tier: "easy" | "medium" | "hard") =>
      atTiers.filter(({ tier: at }) => at === tier).filter(({ quest, tier: at }) => questPaysRoy(quest, at)).length

    expect(share).toBeGreaterThan(0.29)
    expect(share).toBeLessThan(0.31)
    // No tier pays alone, nor kind: the rule spreads over the whole bank.
    for (const tier of ["easy", "medium", "hard"] as const) expect(byTier(tier) / atTiers.length, tier).toBeGreaterThan(0.09)

    for (const kind of new Set(QUEST_BANK.map(({ kind }) => kind))) {
      expect(atTiers.filter(({ quest }) => quest.kind === kind && questPaysRoy(quest, "hard")).length, kind).toBeGreaterThan(0)
    }

    for (const { quest, tier } of atTiers) {
      expect(questPaysRoy(quest, tier), `${quest.id}:${tier}`).toBe(questPaysRoy(quest, tier))
      expect(questRoy(quest, tier) > 0, `${quest.id}:${tier}`).toBe(questPaysRoy(quest, tier))
      // Face value: what the tier sets, double for a critical kill, 250 for a tune.
      if (questPaysRoy(quest, tier)) {
        expect(questRoy(quest, tier), `${quest.id}:${tier}`).toBe(
          quest.kind === "tune-level" ? 250 : { easy: 100, medium: 250, hard: 500 }[tier]! * (quest.kind === "critical-kills" ? 2 : 1),
        )
      }
    }
  })
})

describe("the sentence of a quest", () => {
  it("says what to do and how many times, in French", { timeout: 60_000 }, () => {
    const examples = [
      ["kills:-:smg", "easy", 90],
      ["kills:zombie-runner:shotgun:military", "medium", 60],
      ["wave-family:pistol:hard", "hard", 1],
      ["tune:damage:2", "medium", 2],
      ["critical:rifle", "easy", 15],
    ] as const

    for (const [id, tier, goal] of examples) {
      const quest = QUEST_BANK.find(({ id: of }) => of === id)!
      const label = questLabel(quest, goal)

      expect(label, id).toContain(String(goal))
      expect(label, id).not.toMatch(/undefined|null/)
      expect(quest.tiers, id).toContain(tier)
    }

    for (const quest of QUEST_BANK) {
      const label = questLabel(quest, questGoal(quest, quest.tiers[0]!, 10))

      expect(label).toMatch(/^[A-ZÉ]/)
      expect(label).not.toMatch(/undefined|null|\{|\}/)
    }
  })
})
