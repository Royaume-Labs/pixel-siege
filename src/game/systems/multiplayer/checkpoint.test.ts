import { describe, expect, it, vi } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { fromCheckpoint, restoreRun } from "@/game/run/restore"
import { SpawnManager } from "@/game/world/spawn-manager"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { LootSystem } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"
import type { Checkpoint } from "@/game/systems/multiplayer/checkpoint"
import { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"

describe("restoreRun", () => {
  it("gives the chests of an old checkpoint a style the game still draws, and keeps them as they were", () => {
    const loot = new LootSystem({
      events: new EventBus(),
      world: {
        heightAt: () => 0,
        spawnManager: new SpawnManager(),
        halfExtent: 100,
        spawn: { x: 0, z: 0 },
        chestStyleAt: () => "ordinary",
      },
      context: () => null,
      difficulty: DIFFICULTIES.normal,
      random: () => 0,
      wave: () => 1,
    })
    const run = {
      progression: { restore: vi.fn() } as unknown as ProgressionSystem,
      enemies: {
        enemies: [],
        release: vi.fn(),
        kills: 0,
        adopt: vi.fn(),
        registry: {
          ids: () => [],
        },
      } as unknown as EnemySystem,
      loot,
      ground: null,
      weapons: undefined!,
    }
    // A checkpoint of before the crates left the map names a style the shop keeps; one of before the chests of the owner, their names of then.
    const saved = {
      difficulty: "normal",
      progression: {} as Checkpoint["progression"],
      kills: 0,
      enemies: [],
      pickups: [],
      ground: [],
      players: [],
      chests: [
        {
          id: 1,
          x: 0,
          z: 0,
          content: { type: "points" },
          style: "bank",
          state: "closed",
        },
        {
          id: 2,
          x: 5,
          z: 5,
          content: { type: "ammo" },
          style: "home",
          state: "open",
        },
        {
          id: 3,
          x: 9,
          z: 9,
          content: { type: "ammo" },
          style: "royal",
          state: "emptied",
        },
      ],
    } as unknown as Checkpoint

    restoreRun(run, fromCheckpoint(run.weapons, saved))

    // None of them was a chest of the map: all three stand as the common one.
    expect(loot.chests.map(({ style }) => style)).toEqual(["ordinary", "ordinary", "ordinary"])
    // One caught open had already paid out.
    expect(loot.chests.map(({ container }) => container.state)).toEqual(["closed", "emptied", "emptied"])
  })

  it("keeps the tunes and tags of a weapon left on the ground, and fits it to its new carrier", () => {
    const weapons = createWeaponRegistry()
    const ground = new GroundWeaponSystem({
      heightAt: () => 0,
      collideCircle: () => ({ hit: false }),
    })
    const saved = {
      difficulty: "normal",
      progression: { restore: vi.fn() },
      kills: 0,
      enemies: [],
      pickups: [],
      chests: [],
      players: [],
      ground: [
        {
          id: "pistol",
          rarity: 2,
          tunes: { damage: 2, magazine: 2 },
          tags: { forged: 1 },
          mag: 20,
          ammo: 100,
          x: 0,
          y: 0,
          z: -1,
        },
      ],
    } as unknown as Checkpoint
    const run = {
      progression: { restore: vi.fn() } as unknown as ProgressionSystem,
      enemies: {
        enemies: [],
        release: vi.fn(),
        kills: 0,
        adopt: vi.fn(),
        registry: {
          ids: () => [],
        },
      } as unknown as EnemySystem,
      loot: new LootSystem({
        events: new EventBus(),
        world: {
          heightAt: () => 0,
          spawnManager: new SpawnManager(),
          halfExtent: 100,
          spawn: { x: 0, z: 0 },
          chestStyleAt: () => "ordinary",
        },
        context: () => null,
        difficulty: DIFFICULTIES.normal,
        random: () => 0,
        wave: () => 1,
      }),
      ground,
      weapons,
    }

    restoreRun(run, fromCheckpoint(run.weapons, saved))

    const restored = ground.items[0]!.runtime
    expect(restored.tunes).toEqual({ damage: 2, magazine: 2 })
    expect(restored.tags).toEqual({ forged: 1 })

    const player = new Player({
      id: 1,
      events: new EventBus(),
      position: { x: 0, y: 0, z: 0 },
    })
    player.mods.push("bigmag")
    expect(ground.pickUp(player)).toBe(true)

    const held = player.weaponry.current!
    expect(held.tunes).toEqual({ damage: 2, magazine: 2 })
    expect(held.tags).toEqual({ forged: 1 })
    expect(held.magSize).toBe(held.magazine(player.mods))
    expect(held.ammo).toBe(held.ammoMax)
    weapons.dispose()
  })

  it("leaves out a kind of zombie the game no longer has, as a save does, and counts the kills of the checkpoint", () => {
    const events = new EventBus()
    const loot = new LootSystem({
      events,
      world: {
        heightAt: () => 0,
        spawnManager: new SpawnManager(),
        halfExtent: 100,
        spawn: { x: 0, z: 0 },
        chestStyleAt: () => "ordinary",
      },
      context: () => null,
      difficulty: DIFFICULTIES.normal,
      random: () => 0,
      wave: () => 1,
    })
    const enemies = new EnemySystem({
      events,
      world: createBoxWorld(),
      getPlayer: () => null,
      random: () => 0.5,
    })
    const run = { progression: { restore: vi.fn() } as unknown as ProgressionSystem, enemies, loot, ground: null, weapons: createWeaponRegistry() }
    const zombie = { id: 8, kind: "zombie-standard", x: 0, y: 0, z: 0, speed: 3, summonedBy: 0, guardT: 0 }
    const saved = {
      difficulty: "normal",
      progression: {} as Checkpoint["progression"],
      kills: 3,
      enemies: [{ ...zombie, id: 7, kind: "zombie-of-yore" }, zombie],
      chests: [],
      pickups: [],
      ground: [],
      players: [],
    } as unknown as Checkpoint

    restoreRun(run, fromCheckpoint(run.weapons, saved))

    expect(enemies.enemies.map(({ id, kind }) => [id, kind])).toEqual([[8, "zombie-standard"]])
    expect(enemies.kills).toBe(3)
  })
})
