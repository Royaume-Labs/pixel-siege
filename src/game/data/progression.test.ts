import { describe, expect, it } from "vitest"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"
import { isInPlay } from "@/game/data/kingdom-arms"
import { MODS, type ModRarity } from "@/game/data/mods"
import { BOOST_MULTIPLIER, DAILY_SOFT_CAP, KING_FIRST_FALL_XP, LEVEL_UNLOCKS, PRESTIGE_LEVELS, ROY_FULL_CAP, ROY_PRESTIGE_BONUS, convertedXp, cumulativeXp, difficultiesAt, featuresAt, killXp, modsAt, royCap, royShare, standingFromXp, tunesAt, unlocksAt, type Unlocks, waveXp, weaponsAt, withBoost, xpAfterSoftCap, xpForLevel, type FeatureId } from "@/game/data/progression"
import { TUNES } from "@/game/data/stations"
import { WEAPONS } from "@/game/data/weapons"

const IN_PLAY = WEAPONS.map(({ id }) => id).filter(isInPlay)
const RARITIES: readonly ModRarity[] = ["common", "rare", "epic", "legendary"]
const TUNES_IN_ORDER = ["damage", "accuracy", "magazine", "rate", "reload", "crit", "pierce"]

const modsOf = (rarity: ModRarity) => MODS.filter((mod) => mod.rarity === rarity).map(({ id }) => id)

/** Level of the row that opens `id` among `kind`. */
const openingLevel = (kind: keyof Omit<Unlocks, "level">, id: string): number => {
  const row = LEVEL_UNLOCKS.find((open) => (open[kind] as readonly string[]).includes(id))

  expect(row, `${kind}: ${id}`).toBeDefined()

  return row!.level
}

describe("levels", () => {
  it("costs 500 XP for the first level, 200 more each next one", () => {
    expect(xpForLevel(1)).toBe(500)
    expect(xpForLevel(2)).toBe(700)
    expect(xpForLevel(50)).toBe(10300)
    expect(xpForLevel(51)).toBe(10500)
  })

  it("needs the pinned XP in all", () => {
    expect(cumulativeXp(0)).toBe(0)
    expect([5, 10, 15, 20, 30, 50].map(cumulativeXp)).toEqual([4500, 14000, 28500, 48000, 102000, 270000])
  })

  it("adds the levels up", () => {
    let total = 0

    for (let level = 1; level <= 200; level += 1) {
      total += xpForLevel(level)
      expect(cumulativeXp(level)).toBe(total)
      expect(cumulativeXp(level) - cumulativeXp(level - 1)).toBe(xpForLevel(level))
    }
  })

  it("lands on the level at every boundary up to the last", () => {
    for (let level = 0; level <= PRESTIGE_LEVELS; level += 1) {
      const ready = level === PRESTIGE_LEVELS
      const at = standingFromXp(cumulativeXp(level))

      expect(at, `C(${level})`).toEqual({ level, prestige: 0, into: 0, needed: ready ? 0 : xpForLevel(level + 1), ready })

      if (level === 0) continue

      const short = standingFromXp(cumulativeXp(level) - 1)

      expect(short, `C(${level}) - 1`).toEqual({ level: level - 1, prestige: 0, into: xpForLevel(level) - 1, needed: xpForLevel(level), ready: false })
    }
  })

  it("reads a standing from XP", () => {
    expect(standingFromXp(0)).toEqual({ level: 0, prestige: 0, into: 0, needed: 500, ready: false })
    expect(standingFromXp(499)).toEqual({ level: 0, prestige: 0, into: 499, needed: 500, ready: false })
    expect(standingFromXp(500)).toEqual({ level: 1, prestige: 0, into: 0, needed: 700, ready: false })
    expect(standingFromXp(1100)).toEqual({ level: 1, prestige: 0, into: 600, needed: 700, ready: false })
    expect(standingFromXp(cumulativeXp(49))).toEqual({ level: 49, prestige: 0, into: 0, needed: 10300, ready: false })
  })

  it("holds at the last level, ready to go prestigious, counting what comes beyond", () => {
    const top = cumulativeXp(PRESTIGE_LEVELS)

    expect(standingFromXp(top - 1)).toEqual({ level: 49, prestige: 0, into: 10299, needed: 10300, ready: false })
    expect(standingFromXp(top)).toEqual({ level: 50, prestige: 0, into: 0, needed: 0, ready: true })
    expect(standingFromXp(top + 1)).toEqual({ level: 50, prestige: 0, into: 1, needed: 0, ready: true })
    expect(standingFromXp(top * 3)).toEqual({ level: 50, prestige: 0, into: top * 2, needed: 0, ready: true })
  })

  it("counts the prestiges done, which the XP alone does not", () => {
    expect(standingFromXp(0, 2)).toEqual({ level: 0, prestige: 2, into: 0, needed: 500, ready: false })
    expect(standingFromXp(500, 2)).toEqual({ level: 1, prestige: 2, into: 0, needed: 700, ready: false })
    expect(standingFromXp(cumulativeXp(PRESTIGE_LEVELS), 3)).toEqual({ level: 50, prestige: 3, into: 0, needed: 0, ready: true })
    expect(standingFromXp(0, -1).prestige).toBe(0)
    expect(standingFromXp(0, 2.9).prestige).toBe(2)
    expect(standingFromXp(0, Number.NaN).prestige).toBe(0)
  })

  it("keeps every XP inside one level, up to the last", () => {
    for (let xp = 0; xp < 300_000; xp += 7) {
      const { level, prestige, into, needed, ready } = standingFromXp(xp)

      expect(level, `xp ${xp}`).toBeGreaterThanOrEqual(0)
      expect(level, `xp ${xp}`).toBeLessThanOrEqual(PRESTIGE_LEVELS)
      expect(prestige, `xp ${xp}`).toBe(0)
      expect(into, `xp ${xp}`).toBeGreaterThanOrEqual(0)
      expect(xp, `xp ${xp}`).toBe(cumulativeXp(level) + into)

      if (ready) {
        expect(level, `xp ${xp}`).toBe(PRESTIGE_LEVELS)
        expect(needed, `xp ${xp}`).toBe(0)
      } else {
        expect(level, `xp ${xp}`).toBeLessThan(PRESTIGE_LEVELS)
        expect(needed, `xp ${xp}`).toBe(xpForLevel(level + 1))
        expect(into, `xp ${xp}`).toBeLessThan(needed)
      }
    }
  })

  it("reads nothing under zero, and a fraction whole", () => {
    expect(standingFromXp(-500)).toEqual(standingFromXp(0))
    expect(standingFromXp(499.9)).toEqual(standingFromXp(499))
    expect(standingFromXp(Number.NaN)).toEqual(standingFromXp(0))
  })
})

describe("unlocks", () => {
  it("opens at level 0 the two starting weapons and the six common mods, nothing more", () => {
    expect(weaponsAt(0)).toEqual(["pistol", "smg"])
    expect(modsAt(0)).toEqual(modsOf("common"))
    expect(tunesAt(0)).toEqual([])
    expect(difficultiesAt(0)).toEqual(["easy", "normal"])
    expect(featuresAt(0)).toEqual([])
  })

  it("lists the levels in order, each one opening something", () => {
    const levels = LEVEL_UNLOCKS.map(({ level }) => level)

    expect(levels).toEqual([...levels].sort((left, right) => left - right))
    expect(new Set(levels).size).toBe(levels.length)

    for (const { level, weapons, mods, tunes, difficulties, features } of LEVEL_UNLOCKS) {
      expect(level).toBeGreaterThanOrEqual(0)
      expect(level).toBeLessThanOrEqual(PRESTIGE_LEVELS)
      expect(weapons.length + mods.length + tunes.length + difficulties.length + features.length).toBeGreaterThan(0)
    }
  })

  it("opens every weapon in play by the end of a prestige, and none out of play", () => {
    expect(WEAPONS).toHaveLength(33)
    expect(WEAPONS.map(({ id }) => id).filter((id) => !isInPlay(id))).toEqual(["grenade"])

    const open = weaponsAt(PRESTIGE_LEVELS)

    for (const id of IN_PLAY) expect(open, id).toContain(id)

    expect(open).toHaveLength(IN_PLAY.length)
    expect(open).not.toContain("grenade")
  })

  it("has every weapon in play but the anti-materiel rifle open at level 30", () => {
    expect(IN_PLAY.filter((id) => !weaponsAt(30).includes(id))).toEqual(["anti-materiel-rifle"])
    expect(weaponsAt(35)).toContain("anti-materiel-rifle")
  })

  it("opens the weapons at the levels of the design", () => {
    const opened = LEVEL_UNLOCKS.filter(({ weapons }) => weapons.length > 0).map(({ level, weapons }) => [level, ...weapons])

    expect(opened).toEqual([
      [0, "pistol", "smg"],
      [1, "shotgun", "compact-pistol"],
      [2, "semi-automatic-pistol"],
      [3, "rifle"],
      [4, "machette"],
      [5, "tactical-carbine"],
      [6, "suppressed-machine-gun"],
      [7, "semi-automatic-shotgun"],
      [8, "high-capacity-machine-gun"],
      [9, "axe"],
      [10, "vector"],
      [11, "magnum-revolver"],
      [12, "battle-axe"],
      [13, "burst-rifle"],
      [14, "heavy-assault-rifle"],
      [15, "high-rate-machine-gun"],
      [16, "sniper"],
      [18, "belt-fed-machine-gun"],
      [19, "m249"],
      [20, "railgun"],
      [21, "heavy-machine-gun"],
      [22, "semi-automatic-sniper-rifle"],
      [23, "mossberg500"],
      [24, "automatic-shotgun"],
      [26, "explosive-grenade-launcher"],
      [27, "katana"],
      [28, "rocket"],
      [29, "tesla"],
      [30, "heavy-sniper-rifle"],
      [35, "anti-materiel-rifle"],
    ])
  })

  it("takes the mods in the order of MODS by rarity", () => {
    expect(MODS).toHaveLength(17)
    expect(RARITIES.map((rarity) => modsOf(rarity).length)).toEqual([6, 7, 2, 2])

    for (const id of modsOf("common")) expect(openingLevel("mods", id)).toBe(0)

    expect(modsOf("rare").map((id) => openingLevel("mods", id))).toEqual([8, 10, 11, 12, 13, 14, 15])
    expect(modsOf("epic").map((id) => openingLevel("mods", id))).toEqual([16, 17])
    expect(modsOf("legendary").map((id) => openingLevel("mods", id))).toEqual([18, 19])
  })

  it("has all 17 mods open at 19, in the order of MODS", () => {
    expect(modsAt(7)).toEqual(modsOf("common"))
    expect(modsAt(18)).toEqual(MODS.map(({ id }) => id).slice(0, -1))
    expect(modsAt(19)).toEqual(MODS.map(({ id }) => id))
  })

  it("has all 7 tunes open at 19, in the order of the station", () => {
    expect(tunesAt(5)).toEqual([])
    expect(tunesAt(6)).toEqual(["damage"])
    expect(tunesAt(9)).toEqual(["damage", "accuracy", "magazine"])
    expect(tunesAt(19)).toEqual(Object.keys(TUNES))
    expect(TUNES_IN_ORDER.map((tune) => openingLevel("tunes", tune))).toEqual([6, 7, 9, 10, 12, 16, 19])
  })

  it("opens hard at 10 and nightmare at 20", () => {
    expect(difficultiesAt(9)).toEqual(["easy", "normal"])
    expect(difficultiesAt(10)).toEqual(["easy", "normal", "hard"])
    expect(difficultiesAt(19)).toEqual(["easy", "normal", "hard"])
    expect(difficultiesAt(20)).toEqual(Object.keys(DIFFICULTIES))
    expect(Object.keys(DIFFICULTIES).map((id) => openingLevel("difficulties", id))).toEqual([0, 0, 10, 20])
  })

  it("opens the features at their level, each once", () => {
    const openedAt = LEVEL_UNLOCKS.flatMap(({ level, features }) => features.map((feature): [FeatureId, number] => [feature, level]))

    expect(Object.fromEntries(openedAt)).toEqual({
      "daily-quests": 1,
      medkits: 2,
      grenades: 3,
      "armory-reroll": 4,
      "starting-main-weapon": 5,
      forge: 14,
      "starting-sidearm": 18,
      "weekly-quest": 25,
      "siege-mode": 30,
      crosshair: 35,
      "fourth-mod": 40,
      "fourth-daily-quest": 45,
      "card-frame": 45,
    })
    expect(new Set(openedAt.map(([feature]) => feature)).size).toBe(13)
    expect(featuresAt(0)).toEqual([])
    expect(featuresAt(1)).toEqual(["daily-quests"])
    expect(featuresAt(34)).toHaveLength(9)
    expect(featuresAt(35)).toEqual([
      "daily-quests",
      "medkits",
      "grenades",
      "armory-reroll",
      "starting-main-weapon",
      "forge",
      "starting-sidearm",
      "weekly-quest",
      "siege-mode",
      "crosshair",
    ])
    expect(featuresAt(44)).toHaveLength(11)
    expect(featuresAt(45).slice(-2)).toEqual(["fourth-daily-quest", "card-frame"])
    expect(featuresAt(45)).toHaveLength(13)
  })

  it("cumulates the rows in the order of the levels", () => {
    for (let level = 0; level <= PRESTIGE_LEVELS; level += 1) {
      const rows = LEVEL_UNLOCKS.filter((row) => row.level <= level)

      const open = unlocksAt(level)

      expect(open.level).toBe(level)
      expect(open.weapons).toEqual(rows.flatMap(({ weapons }) => weapons))
      expect(open.mods).toEqual(rows.flatMap(({ mods }) => mods))
      expect(open.tunes).toEqual(rows.flatMap(({ tunes }) => tunes))
      expect(open.difficulties).toEqual(rows.flatMap(({ difficulties }) => difficulties))
      expect(open.features).toEqual(rows.flatMap(({ features }) => features))
    }
  })

  it("reads a level past the last as the last one, and under zero as level 0", () => {
    expect(unlocksAt(PRESTIGE_LEVELS + 10)).toBe(unlocksAt(PRESTIGE_LEVELS))
    expect(unlocksAt(-1)).toBe(unlocksAt(0))
    expect(unlocksAt(Number.NaN)).toBe(unlocksAt(0))
    expect(unlocksAt(12.9).level).toBe(12)
  })

  it("is deeply immutable", () => {
    expectDeeplyFrozen(LEVEL_UNLOCKS)
    expectDeeplyFrozen(unlocksAt(PRESTIGE_LEVELS))

    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      LEVEL_UNLOCKS[0].weapons.push("rifle")
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      LEVEL_UNLOCKS.pop()
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      unlocksAt(3).level = 12
    }).toThrow(TypeError)
  })
})

describe("ROY cap", () => {
  it("rises a step every three levels up to 15, then by the ramp", () => {
    expect([0, 2, 3, 5, 6, 8, 9, 11, 12, 15, 16].map((level) => royCap(level, 0))).toEqual([200, 200, 300, 300, 400, 400, 500, 500, 600, 600, 700])
    expect([20, 25, 30, 40, 50].map((level) => royCap(level, 0))).toEqual([2050, 3700, 5400, 8750, 12000])
  })

  it("adds the bonus of a prestige, three at the most", () => {
    expect(ROY_PRESTIGE_BONUS).toBe(1000)
    expect(royCap(0, 1)).toBe(1200)
    expect(royCap(50, 1)).toBe(13000)
    expect(royCap(50, 3)).toBe(15000)
    expect(royCap(50, 10)).toBe(15000)
    expect(royCap(0, 3)).toBe(3200)
    expect(royCap(0, 10)).toBe(3200)
  })

  it("never falls from a level to the next, nor above the most", () => {
    for (let level = 0; level < PRESTIGE_LEVELS; level += 1) {
      expect(royCap(level + 1, 0), `level ${level}`).toBeGreaterThanOrEqual(royCap(level, 0))
      expect(royCap(level + 1, 1), `level ${level}`).toBeGreaterThanOrEqual(royCap(level, 1))
    }

    for (let level = 0; level <= PRESTIGE_LEVELS + 5; level += 1) expect(royCap(level, 99)).toBeLessThanOrEqual(15000)
  })

  it("reads a level past fifty as fifty, and under zero as zero", () => {
    expect(royCap(80, 0)).toBe(12000)
    expect(royCap(-3, 0)).toBe(200)
    expect(royCap(Number.NaN, Number.NaN)).toBe(200)
  })

  it("takes the share of a cap on the full cap", () => {
    expect(ROY_FULL_CAP).toBe(12000)
    expect(royShare(12000)).toBe(1)
    expect(royShare(15000)).toBe(1.25)
    expect(royShare(0)).toBe(0)
    expect(royShare(royCap(0, 0))).toBeCloseTo(200 / 12000, 12)
  })
})

describe("XP", () => {
  it("reads the multipliers of the difficulties", () => {
    expect(Object.values(DIFFICULTIES).map(({ scoreMul }) => scoreMul)).toEqual([0.7, 1, 1.5, 2.2])
    expect(Object.values(DIFFICULTIES).map(({ scoreMul }) => waveXp(10, scoreMul))).toEqual([70, 100, 150, 220])
    expect(Object.values(DIFFICULTIES).map(({ scoreMul }) => killXp(100, scoreMul))).toEqual([70, 100, 150, 220])
  })

  it("gives 10 XP a wave and 1 a kill, rounded", () => {
    expect(waveXp(1, 1)).toBe(10)
    expect(waveXp(1, DIFFICULTIES.easy.scoreMul)).toBe(7)
    expect(waveXp(3, DIFFICULTIES.nightmare.scoreMul)).toBe(66)
    expect(waveXp(0, 1)).toBe(0)
    expect(killXp(1, 1)).toBe(1)
    expect(killXp(7, DIFFICULTIES.easy.scoreMul)).toBe(5)
    expect(killXp(0, DIFFICULTIES.nightmare.scoreMul)).toBe(0)
    expect(KING_FIRST_FALL_XP).toBe(500)
  })

  it("gives waves and kills in full up to 5000 a day, a quarter beyond", () => {
    expect(DAILY_SOFT_CAP).toBe(5000)
    expect(xpAfterSoftCap(0, 0)).toBe(0)
    expect(xpAfterSoftCap(0, 1000)).toBe(1000)
    expect(xpAfterSoftCap(4000, 2000)).toBe(1250)
    expect(xpAfterSoftCap(4990, 20)).toBe(13)
    expect(xpAfterSoftCap(5000, 1000)).toBe(250)
    expect(xpAfterSoftCap(9000, 1000)).toBe(250)
    expect(xpAfterSoftCap(0, 30000)).toBe(11250)
    expect(xpAfterSoftCap(4999, 2)).toBe(1)
    expect(xpAfterSoftCap(4999, 3)).toBe(2)
  })

  it("gives a day of gains what the day gives in one go", () => {
    let earned = 0
    let kept = 0

    for (let wave = 0; wave < 10; wave += 1) {
      const xp = xpAfterSoftCap(earned, 1000)
      earned += xp
      kept += xp
    }

    expect(kept).toBe(6250)
    expect(xpAfterSoftCap(0, 10000)).toBe(6250)
  })

  it("doubles under a boost", () => {
    expect(BOOST_MULTIPLIER).toBe(2)
    expect(withBoost(500)).toBe(1000)
    expect(withBoost(waveXp(10, DIFFICULTIES.hard.scoreMul))).toBe(300)
  })
})

describe("conversion", () => {
  it("gives a player of before 100 a best wave, 200 a run and 1 a ten kills", () => {
    expect(convertedXp({ bestWave: 30, runs: 40, kills: 6000 })).toBe(11600)
    expect(convertedXp({ bestWave: 1, runs: 1, kills: 10 })).toBe(301)
    expect(convertedXp({ bestWave: 0, runs: 0, kills: 10 })).toBe(1)
    expect(convertedXp({ bestWave: 0, runs: 0, kills: 9 })).toBe(0)
    expect(convertedXp({ bestWave: 0, runs: 0, kills: 0 })).toBe(0)
  })

  it("stands a converted player at level 8", () => {
    expect(standingFromXp(convertedXp({ bestWave: 30, runs: 40, kills: 6000 }))).toEqual({ level: 8, prestige: 0, into: 2000, needed: 2100, ready: false })
  })
})
