import { describe, expect, it, vi } from "vitest"
import { GAME_STATES } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { WAVES } from "@/game/data/waves"
import { createDamageSource } from "@/game/weapons/damage"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { bareMap } from "@/game/world/map-test-helper"
import { isWalkable, kindAt } from "@/game/world/royaume/grid"
import { World } from "@/game/world/world"
import { createStubInput } from "@/game/systems/player/player-test-world"
import type { CameraController } from "@/game/systems/camera/camera-controller"
import { captureRun, type Checkpoint } from "@/game/systems/multiplayer/checkpoint"
import { safeStandOf } from "@/game/run/run-snapshot"
import type { MapDefinition } from "@/game/world/map-definition"
import type { SavedGame } from "@/shared/types/saved-game"
import type { Session } from "@/game/net/session"

const createGame = (map: MapDefinition) => {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  // Partial stub: only the members the game calls.
  const cameraController = { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    input,
    cameraController: cameraController as unknown as CameraController,
    world: new World({ generator: map }),
    loadout: ["rifle", "pistol"],
  })

  return game
}

const advance = (game: Game, seconds: number) => {
  for (let left = seconds; left > 0; left -= 0.05) game.update(0.05)
}

/** Bring the whole wave at once, and kill it with the rifle of the player. */
const clearWave = (game: Game) => {
  const spots = Array.from({ length: WAVES.liveCap }, (_, index) => ({ x: 8 + (index % 8) * 0.5, z: 8 + Math.floor(index / 8) * 0.5, yaw: 0 }))
  const source = createDamageSource({ attacker: game.player!, weaponId: "rifle" })

  for (let round = 0; round < 10 && game.progression!.phase === "fighting"; round++) {
    game.progression!.surge(spots)

    for (const enemy of [...game.enemySystem!.enemies]) {
      while (enemy.alive) enemy.isAttacked(1e6, source)
    }

    game.update(0.05)
  }
}

/**
 * A run kept at `wave` on a map the game no longer holds: its ground, its
 * chests and its zombies stand where that map put them, which this one cannot
 * trust.
 */
const keptOnAnotherMap = (wave: number): SavedGame => {
  const game = createGame(bareMap())

  game.startRun("SAVED-ELSEWHERE", { difficulty: "hard" })
  game.startWaves()

  for (let w = 1; w < wave; w++) {
    clearWave(game)
    game.chooseMod(game.progression!.offer[0]!.id)
    advance(game, WAVES.breakTime + 2)
  }

  advance(game, 6)
  const saved = game.squad.save()!

  expect(saved.state!.progression.wave).toBe(wave)
  expect(saved.state!.enemies.length).toBeGreaterThan(0)
  return {
    ...saved,
    state: {
      ...saved.state!,
      map: { id: "the-map-before", version: 1 },
    },
  }
}

/** Where the player stands: on the ground, inside the walls, on ground one walks, in no closed box. */
const expectSafeStand = (
  game: Game,
  at: {
    x: number
    z: number
  },
) => {
  const { position } = game.player!
  const ground = game.world.heightAt(position.x, position.z)

  expect([position.x, position.z]).toEqual([at.x, at.z])
  expect(position.y).toBe(ground)
  expect(position.z).toBeLessThan(game.world.map!.fixtures!.gateZ)
  expect(isWalkable(kindAt(position.x, position.z))).toBe(true)
  expect(game.world.collideCircle({ x: position.x, z: position.z }, 0.4, ground, 1.8).hit).toBe(false)
}

/** What stands on the ground of the map: a chest, a station, a zombie, never in a wall nor under the floor. */
const expectOnTheGround = (game: Game, x: number, z: number, radius: number, height: number) => {
  const ground = game.world.heightAt(x, z)

  expect(isWalkable(kindAt(x, z)), `${x},${z}`).toBe(true)
  expect(game.world.collideCircle({ x, z }, radius, ground, height).hit, `${x},${z}`).toBe(false)
}

describe("a run kept on another map", () => {
  it.each([1, 5])("keeps what the player earned at wave %i, and sets them back on their feet inside the walls", (wave) => {
    const saved = keptOnAnotherMap(wave)
    const before = saved.state!
    const game = createGame(mapForMode(DEFAULT_MODE))

    game.startRun(saved.seed, { difficulty: saved.difficulty as "hard" })
    game.startWaves(saved)

    expect(game.state).toBe(GAME_STATES.PLAYING)
    // The wave, the score, the kills, the mods and the kit with its attachments.
    expect(game.progression!.wave).toBe(wave)
    expect(game.progression!.score).toBe(before.progression.score)
    expect(game.enemySystem!.kills).toBe(saved.kills)
    expect(game.player!.mods).toEqual(saved.mods)
    expect(game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["rifle", "pistol"])
    expect(game.progression!.phase).toBe("fighting")

    expectSafeStand(game, mapForMode(DEFAULT_MODE).resumeInside)

    // The chests are this map's, laid again for the wave, on ground one walks.
    expect(game.loot!.chests.length).toBeGreaterThan(0)
    for (const { x, z } of game.loot!.chests) expectOnTheGround(game, x, z, 1, 1.5)

    // The zombies of the wave come up around the player, at a distance, on their feet.
    const { position } = game.player!
    const floor = game.world.heightAt(position.x, position.z)

    expect(game.enemySystem!.enemies.length).toBeGreaterThan(0)
    for (const enemy of game.enemySystem!.enemies) {
      const { x, y, z } = enemy.position

      expect(Math.hypot(x - position.x, z - position.z)).toBeGreaterThanOrEqual(WAVES.spawnDistance.min)
      expect(y).toBe(game.world.heightAt(x, z))
      expect(Math.abs(y - floor)).toBeLessThanOrEqual(2)
      expectOnTheGround(game, x, z, 0.4, 1.8)
    }

    // Inside with the wave on: the gate shuts behind.
    advance(game, 0.2)
    expect(game.world.map!.fixtures!.entranceOpen).toBe(false)
  })

  it("sets the player at the arrival when no wave was launched, and inside the walls otherwise", () => {
    const game = createGame(mapForMode(DEFAULT_MODE))

    game.startRun()

    expect(safeStandOf(game, "idle")).toBe(game.world.spawn)
    expect(safeStandOf(game, "fighting")).toEqual(mapForMode(DEFAULT_MODE).resumeInside)
  })

  it("stands the stations of a break on the ground of this map", () => {
    const saved = keptOnAnotherMap(2)
    const game = createGame(mapForMode(DEFAULT_MODE))

    // Left at the break, with stations the old map stood where it wanted.
    game.startRun(saved.seed)
    game.startWaves(saved)
    clearWave(game)
    game.chooseMod(game.progression!.offer[0]!.id)
    const before = game.squad.save()!
    const left = {
      ...before,
      state: {
        ...before.state!,
        stations: [{ kind: "armory", x: 700, y: 0, z: -700, yaw: 0 }],
        map: { id: "the-map-before", version: 1 },
      },
    } as SavedGame

    const second = createGame(mapForMode(DEFAULT_MODE))

    second.startRun(left.seed)
    second.startWaves(left)

    expect(second.progression!.phase).toBe("break")
    expect(second.shop.stations.stations).toHaveLength(0)
    advance(second, 0.5)
    expect(second.shop.stations.stations.length).toBeGreaterThan(0)
    // Each stands on its own box: on ground one walks, at the height of that ground.
    for (const station of second.shop.stations.stations) {
      expect(isWalkable(kindAt(station.x, station.z)), `${station.x},${station.z}`).toBe(true)
      expect(station.y, `${station.x},${station.z}`).toBe(second.world.heightAt(station.x, station.z))
      expect(station.z).toBeLessThan(second.world.map!.fixtures!.gateZ)
    }
    expectSafeStand(second, mapForMode(DEFAULT_MODE).resumeInside)
  })

  it("goes on the same way for a session whose checkpoint was kept on another map", () => {
    const host = createGame(bareMap())

    host.startRun("SESSION-ELSEWHERE")
    host.startWaves()
    advance(host, 6)

    const checkpoint: Checkpoint = captureRun(
      { progression: host.progression!, enemies: host.enemySystem!, loot: host.loot!, ground: host.groundWeapons, weapons: host.weaponRegistry },
      host.difficulty.id,
      [
        [0, { kit: null, x: 700, y: 0, z: 700, yaw: 0, hp: 100, winds: 2, alive: true }],
        [1, { kit: null, x: -700, y: 0, z: -700, yaw: 0, hp: 50, winds: 1, alive: true }],
      ],
      { id: "the-map-before", version: 1 },
    )

    const game = createGame(mapForMode(DEFAULT_MODE))

    game.startRun("SESSION-ELSEWHERE")
    game.session = { id: 0 } as unknown as Session
    game.squad.resume(checkpoint)

    expect(game.progression!.phase).toBe("fighting")
    expect(game.enemySystem!.kills).toBe(checkpoint.kills)
    expectSafeStand(game, mapForMode(DEFAULT_MODE).resumeInside)
    // Whoever comes back is set down inside as well.
    expect(game.loot!.chests.length).toBeGreaterThan(0)
    expect(game.enemySystem!.enemies.length).toBeGreaterThan(0)
    for (const enemy of game.enemySystem!.enemies) expectOnTheGround(game, enemy.position.x, enemy.position.z, 0.4, 1.8)
  })
})
