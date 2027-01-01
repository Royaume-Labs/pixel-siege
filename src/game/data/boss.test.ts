import { describe, expect, it } from "vitest"

import { EventBus } from "@/game/core/event-bus"
import { BOSS, BOSS_SEATS, isBoss, isKingWave, KING_WAVE } from "@/game/data/boss"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { WAVES } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { ZOMBIES } from "@/game/data/zombies/index"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"
import { Player } from "@/game/entities/player/player"
import { SleepingBoss } from "@/game/entities/enemy/zombies/sleeping-boss"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { createEnemyRegistry } from "@/game/systems/enemies/enemy-registry"
import { ProgressionSystem } from "@/game/systems/progression/progression-system"
import { bareMap } from "@/game/world/map-test-helper"
import { World } from "@/game/world/world"

describe("the king's wave", () => {
  it("is the last one of a run, and none before it", () => {
    expect(isKingWave(WAVES.total)).toBe(true)
    expect(isKingWave(WAVES.total + 1)).toBe(true)
    expect(isKingWave(WAVES.total - 1)).toBe(false)
    expect(isKingWave(1)).toBe(false)
  })

  it("is the king and his tiger alone: the sheets that say so, asleep as the bosses are", () => {
    expect(KING_WAVE).toEqual([BOSS.king, BOSS.tiger])
    expect(Object.keys(ZOMBIES).filter(isBoss)).toEqual(KING_WAVE)
    expect(
      Object.entries(ZOMBIES)
        .filter(([, sheet]) => sheet.boss)
        .map(([kind]) => kind),
    ).toEqual(KING_WAVE)
    expect(isBoss(GOLD_ZOMBIE_KIND)).toBe(false)

    const registry = createEnemyRegistry()

    for (const [kind, sheet] of Object.entries(ZOMBIES)) {
      const enemy = registry.create(kind, {
        id: 1,
        position: { x: 0, y: 0, z: 0 },
        difficulty: DIFFICULTIES.normal,
        wave: 1,
        events: new EventBus(),
        random: () => 0.5,
      })
      expect(enemy instanceof SleepingBoss, kind).toBe(Boolean(sheet.boss))
    }
  })

  it("keeps its two seats apart and frozen", () => {
    const [[king, atThrone], [tiger, beside]] = BOSS_SEATS

    expect(king).toBe(BOSS.king)
    expect(atThrone).toEqual({ x: 0, z: 0 })
    expect(tiger).toBe(BOSS.tiger)
    expect(Math.hypot(beside!.x, beside!.z)).toBeGreaterThan(2)
    expectDeeplyFrozen(BOSS_SEATS)
  })
})

describe("the king's wave set on the map", () => {
  it("sets the king on the throne and his tiger beside it, on their feet facing south, their health grown with the squad", () => {
    const throne = { x: 10, z: -5 }
    const map = {
      ...bareMap(),
      boss: { throne, rise: 2, hall: bareMap().boss.hall },
    }
    const events = new EventBus()
    const world = new World({ generator: map }).regenerate("KING")
    const player = new Player({ events })
    const enemies = new EnemySystem({
      events,
      world,
      getPlayer: () => player,
      random: () => 0.5,
    })
    const progression = new ProgressionSystem({
      events,
      world,
      enemies,
      getPlayer: () => player,
      playerCount: () => 3,
      difficulty: DIFFICULTIES.normal,
      random: () => 0.5,
    })

    progression.start(WAVES.total)

    expect(enemies.enemies.map(({ kind }) => kind)).toEqual(KING_WAVE)
    expect(progression.pending).toBe(0)

    const sheets = createEnemyRegistry()

    for (const [index, enemy] of enemies.enemies.entries()) {
      const [kind, from] = BOSS_SEATS[index]!

      expect(enemy.kind).toBe(kind)
      expect(enemy.position).toEqual({ x: throne.x + from.x, y: 2, z: throne.z + from.z })
      expect(enemy.spawnT).toBe(0)
      expect(enemy.yaw).toBe(Math.PI)
      expect(enemy.hp).toBe(sheets.get(kind).hp * (1 + 2 * BOSS.healthPerExtraPlayer))
      expect(enemy.maxHp).toBe(enemy.hp)
    }
  })
})
