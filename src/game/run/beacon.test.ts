import { describe, expect, it, vi } from "vitest"
import { createDamageSource } from "@/game/weapons/damage"
import { GAME_STATES } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { createStubInput } from "@/game/systems/player/player-test-world"
import type { CameraController } from "@/game/systems/camera/camera-controller"
import type { KingdomScene } from "@/game/world/royaume/plan"
import { World } from "@/game/world/world"
import { WAVES } from "@/game/data/waves"
import { STATION, STATIONS } from "@/game/data/stations"
import { PROGRESSION_EVENTS, type Storm } from "@/game/systems/progression/progression-system"

/** The kingdom with nothing built in it: the run has its stations and its chests, and builds in no time. */
const EMPTY_KINGDOM: KingdomScene = {
  props: [],
  roads: [],
  patches: [],
  glows: [],
  pools: [],
  trees: [],
}

const createGame = () => {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  // Partial stub: only the members the game calls.
  const cameraController = { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
  const world = new World({
    generator: {
      generate: () => ({
        seedStr: "TEST",
        colliders: [],
        spawn: { x: 0, z: 0 },
        kingdom: EMPTY_KINGDOM,
      }),
    },
  }).regenerate("TEST")
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    input,
    cameraController: cameraController as unknown as CameraController,
    world,
    loadout: ["rifle", "pistol"],
    seed: "BEACON",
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

/** A run at its break, the stations standing, the player looking north. */
const atBreak = () => {
  const game = createGame()
  game.startRun()
  game.startWaves()
  clearWave(game)
  game.chooseMod(game.progression!.offer[0].id)
  game.player!.yaw = 0
  advance(game, 1)
  expect(game.progression!.phase).toBe("break")
  return game
}

describe("the beacon", () => {
  it("stands within the stalls at the break, and opens its screen like them", () => {
    const game = atBreak()
    const stalls = ["supply", "workbench", "armory"].map((kind) => game.shop.stations.stations.find((station) => station.kind === kind)!)

    const beacon = game.shop.stations.stations.find(({ kind }) => kind === "beacon")!

    expect(beacon).toMatchObject({ x: 0, z: -STATIONS.beacon.reach })
    expect(stalls.every(({ z }) => z < 0)).toBe(true)
    // Every station stops bodies, the beacon included.
    expect(game.world.colliders).toHaveLength(4)

    const player = game.player!
    player.position.z = beacon.z + STATION.reach - 1
    expect(game.interaction.interact(player, INPUT_ACTIONS.USE_STATION)?.id).toBe("station")
    expect(game.state).toBe(GAME_STATES.SHOP)
    game.closeShop()
    expect(game.state).toBe(GAME_STATES.PLAYING)
  })

  it("calls the next wave at once: the stations stay until the lightning lands, then go", () => {
    const game = atBreak()
    const beacon = game.shop.stations.stations.find(({ kind }) => kind === "beacon")!
    const storms: Storm[] = []
    game.events.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => storms.push(storm))

    game.openShop()
    game.callWave()

    expect(game.state).toBe(GAME_STATES.PLAYING)
    expect(game.progression!.phase).toBe("fighting")
    expect(game.progression!.wave).toBe(2)
    expect(game.announcement?.wave).toBe(2)
    expect(storms).toHaveLength(1)
    expect(storms[0]!.at).toEqual({ x: beacon.x, y: beacon.y, z: beacon.z })
    expect(storms[0]!.strikes.length).toBeGreaterThan(0)

    // The stations stand a moment longer, for the light to rise, and serve nothing more.
    expect(game.shop.calling).toBe(true)
    advance(game, WAVES.callStrikeDelay - 0.2)
    expect(game.shop.stations.stations).toHaveLength(4)
    expect(game.world.colliders).toHaveLength(4)
    expect(game.enemySystem!.enemies).toHaveLength(0)
    game.player!.position.z = beacon.z + STATION.reach - 1
    expect(game.interaction.interact(game.player!, INPUT_ACTIONS.USE_STATION)).toBeNull()

    // The lightning lands: the first zombies come up where it struck.
    advance(game, 0.4)
    expect(game.enemySystem!.enemies.map(({ position }) => ({ x: position.x, z: position.z }))).toEqual(storms[0]!.strikes)

    // Then the stations go, and nothing is left to call.
    advance(game, 1.5)
    expect(game.shop.calling).toBe(false)
    expect(game.shop.stations.stations).toHaveLength(0)
    expect(game.world.colliders).toHaveLength(0)
    game.callWave()
    expect(storms).toHaveLength(1)
  })

  it("calls nothing outside a break", () => {
    const game = createGame()
    game.startRun()
    game.startWaves()
    let called = 0
    game.events.on(PROGRESSION_EVENTS.WAVE_CALLED, () => called++)

    game.callWave()

    expect(called).toBe(0)
    expect(game.progression!.wave).toBe(1)
  })
})
