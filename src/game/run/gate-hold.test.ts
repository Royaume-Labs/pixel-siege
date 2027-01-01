import { describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { GAME_STATES } from "@/game/core/constants"
import { EventBus } from "@/game/core/event-bus"
import { GATE_HOLD } from "@/game/data/gate"
import { WAVES } from "@/game/data/waves"
import { createDamageSource } from "@/game/weapons/damage"
import { createStubInput } from "@/game/systems/player/player-test-world"
import type { CameraController } from "@/game/systems/camera/camera-controller"
import type { Session } from "@/game/net/session"
import type { Link } from "@/game/systems/multiplayer/context"
import type { SavedGame } from "@/shared/types/saved-game"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { World } from "@/game/world/world"
import { Player } from "@/game/entities/player/player"
import { royaumeFixtures } from "@/game/world/royaume/operation-royaume"
import { hudReport } from "@/game/run/hud-report"
import { safeStandOf } from "@/game/run/run-snapshot"

const map = mapForMode(DEFAULT_MODE)
const fixtures = map.fixtures!
const DT = 0.05

const createGame = (session?: Partial<Session>, start = true) => {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  const cameraController = { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    input,
    cameraController: cameraController as unknown as CameraController,
    world: new World({ generator: map }),
    seed: "GATE",
  })
  if (session) game.session = session as Session
  // On foot, at the arrival: outside the gate.
  if (start) game.startRun("GATE")
  return game
}

const advance = (game: Game, seconds: number) => {
  for (let left = seconds; left > 0; left -= DT) game.update(DT)
}

const inside = (game: Game) => {
  const { resumeInside } = map
  const player = game.player!

  player.position.x = resumeInside.x
  player.position.z = resumeInside.z
  player.position.y = game.world.heightAt(resumeInside.x, resumeInside.z)
}

/** A link of a session that decides nothing more than the gate: the game asks it whether the squad is frozen, and tells it its frame. */
const linkOf = (role: "host" | "guest", others: readonly Player[]) =>
  ({
    role,
    others,
    frozen: () => false,
    update: () => {},
    act: () => {},
    setPaused: () => {},
    vote: () => {},
    call: () => {},
    dispose: () => {},
  }) as unknown as Link

const otherAt = (x: number, z: number) =>
  new Player({
    id: 2,
    events: new EventBus(),
    position: { x, y: 0, z },
  })

/** The wave on: every zombie of it is struck down at once, until the break comes. */
const clearWave = (game: Game) => {
  const spots = Array.from({ length: WAVES.liveCap }, (_, index) => ({ x: 8 + (index % 8) * 0.5, z: 8 + Math.floor(index / 8) * 0.5, yaw: 0 }))
  const source = createDamageSource({ attacker: game.player!, weaponId: "rifle" })

  for (let round = 0; round < 10 && game.progression!.phase === "fighting"; round++) {
    game.progression!.surge(spots)
    for (const enemy of [...game.enemySystem!.enemies]) {
      while (enemy.alive) enemy.isAttacked(1e6, source)
    }
    game.update(DT)
  }
}

describe("the gate of the kingdom", () => {
  it("holds the first wave while a player stands outside, and tells them to pass the gate", () => {
    const game = createGame()

    game.startWaves()
    expect(game.player!.position.z).toBeGreaterThan(fixtures.gateZ)
    advance(game, 5)

    expect(game.progression!.phase).toBe("idle")
    expect(game.enemySystem!.enemies).toHaveLength(0)
    expect(fixtures.entranceOpen).toBe(true)
    expect(hudReport(game).gate).toEqual({ seconds: null })

    // Alone outside, nobody waits for them: no grace runs.
    advance(game, GATE_HOLD.grace + 10)
    expect(game.progression!.phase).toBe("idle")
    expect(hudReport(game).gate).toEqual({ seconds: null })
  })

  it("shuts the gate first, then starts the wave once every living player is in", () => {
    const game = createGame()

    game.startWaves()
    advance(game, 1)
    inside(game)

    game.update(DT)
    // The gate is told to shut; the wave waits one more frame for it.
    expect(fixtures.entranceOpen).toBe(false)
    expect(game.progression!.phase).toBe("idle")
    expect(hudReport(game).gate).toBeNull()

    game.update(DT)
    expect(game.progression!.phase).toBe("fighting")
    expect(game.progression!.wave).toBe(1)
    expect(game.gateHold.waiting).toBe(false)
    // The leaves take seconds to close: the box lives once they have.
    advance(game, 6)
    expect(royaumeFixtures.entrance.box.alive).toBe(true)
  })

  it("waits for the last living player: the dead are not waited for", () => {
    const game = createGame()
    const fallen = otherAt(0, game.world.spawn.z)
    const standing = otherAt(0, game.world.spawn.z)

    fallen.alive = false
    game.link = linkOf("host", [fallen, standing])
    game.startWaves()
    inside(game)
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(true)

    standing.position.z = map.resumeInside.z
    standing.position.x = map.resumeInside.x
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
    expect(game.progression!.phase).toBe("fighting")
  })

  it("never opens again during the run: whoever stands outside is set inside, and a pause changes nothing", () => {
    const game = createGame()

    game.startWaves()
    advance(game, 1)
    inside(game)
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)

    // A guest left outside once the gate is shut: the gate stays shut, and they stand inside.
    const late = otherAt(game.world.spawn.x, game.world.spawn.z)
    game.link = linkOf("host", [late])
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
    expect(late.position.z).toBeLessThan(fixtures.gateZ)
    expect(game.world.walkableAt(late.position.x, late.position.z)).toBe(true)

    game.pause()
    advance(game, 3)
    expect(game.state).toBe(GAME_STATES.PAUSED)
    game.resume()
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(false)
    expect(game.progression!.phase).toBe("fighting")
  })

  it("stays shut through the break", () => {
    const game = createGame()

    game.startWaves()
    advance(game, 1)
    inside(game)
    advance(game, 0.2)
    clearWave(game)

    expect(game.progression!.phase).toBe("choosing")
    game.chooseMod(game.progression!.offer[0]!.id)
    expect(game.progression!.phase).toBe("break")
    expect(fixtures.entranceOpen).toBe(false)
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(false)
  })

  it("sets down inside whoever joins a run under way, and whoever gets back on their feet once the gate is shut", () => {
    // A run under way: no arrival for the one who joins, and the gate is shut behind the squad.
    const joiner = createGame(undefined, false)

    joiner.startRun("GATE", {
      drop: { skippable: false },
      session: {
        takeUnderway: () => true,
      } as unknown as Session,
    })
    expect(joiner.player!.position.z).toBeLessThan(fixtures.gateZ)
    expect([joiner.player!.position.x, joiner.player!.position.z]).toEqual([map.resumeInside.x, map.resumeInside.z])

    const game = createGame()

    game.startWaves()
    expect(safeStandOf(game, "idle")).toBe(game.world.spawn)
    inside(game)
    advance(game, DT)
    // Told to shut, the wave not yet on: nobody is set down at the arrival any more.
    expect(safeStandOf(game, "idle")).toEqual(map.resumeInside)
    expect(safeStandOf(game, "fighting")).toEqual(map.resumeInside)
  })

  it("sets a player who stays outside past the grace inside, and shuts the gate: the seconds are told", () => {
    const game = createGame()
    const first = otherAt(game.world.spawn.x, game.world.spawn.z)

    game.link = linkOf("host", [first])
    game.startWaves()
    // Both outside: nobody inside waits, no grace runs.
    advance(game, 1)
    expect(hudReport(game).gate).toEqual({ seconds: null })

    first.position.x = map.resumeInside.x
    first.position.z = map.resumeInside.z
    advance(game, 5)
    const told = hudReport(game).gate!

    expect(told.seconds).not.toBeNull()
    expect(told.seconds!).toBeGreaterThan(GATE_HOLD.grace - 7)
    expect(told.seconds!).toBeLessThan(GATE_HOLD.grace - 3)
    expect(fixtures.entranceOpen).toBe(true)

    advance(game, GATE_HOLD.grace)
    expect(fixtures.entranceOpen).toBe(false)
    expect(game.player!.position.z).toBeLessThan(fixtures.gateZ)
    expect(game.progression!.phase).toBe("fighting")
  })

  it("decides nothing on a guest: the gate is the host's", () => {
    const game = createGame()

    game.link = linkOf("guest", [])
    game.startWaves()
    inside(game)
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(true)
    expect(game.progression!.phase).toBe("idle")
  })

  it("goes on from a save made after the gate shut with the gate shut and the wave going", () => {
    const first = createGame()

    first.startWaves()
    advance(first, 1)
    inside(first)
    advance(first, 0.2)
    const saved = first.squad.save()!

    expect(saved.state!.fixtures).toContain(":0")

    const second = createGame()

    second.startWaves(saved)
    expect(fixtures.entranceOpen).toBe(false)
    expect(second.progression!.phase).toBe("fighting")
    expect(second.gateHold.waiting).toBe(false)
    advance(second, 1)
    expect(fixtures.entranceOpen).toBe(false)
  })

  it("waits at the gate again for a run left before the gate shut", () => {
    const first = createGame()

    first.startWaves()
    advance(first, 1)
    inside(first)
    advance(first, 0.2)
    const saved = first.squad.save()!
    // As it stood before the gate shut: no wave, the gate as it was built, the player still outside.
    const before = {
      ...saved,
      wave: 1,
      state: {
        ...saved.state!,
        progression: { ...saved.state!.progression, phase: "idle" as const, wave: 0 },
        enemies: [],
        fixtures: undefined,
        player: { ...saved.state!.player, x: first.world.spawn.x, z: first.world.spawn.z },
      },
    }

    const second = createGame()

    second.startWaves(before as SavedGame)
    expect(second.player!.position.z).toBeGreaterThan(fixtures.gateZ)
    expect(fixtures.entranceOpen).toBe(true)
    expect(second.progression!.phase).toBe("idle")
    expect(second.gateHold.waiting).toBe(true)
    expect(hudReport(second).gate).toEqual({ seconds: null })

    inside(second)
    advance(second, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
    expect(second.progression!.phase).toBe("fighting")
  })

  it("opens the gate again at the end of the run, and the next run finds the map as it was built", () => {
    const game = createGame()

    game.startWaves()
    advance(game, 1)
    inside(game)
    advance(game, 6)
    expect(royaumeFixtures.entrance.box.alive).toBe(true)

    game.endRun()
    expect(fixtures.entranceOpen).toBe(true)
    expect(game.gateHold.waiting).toBe(false)

    game.returnToMenu()
    game.startRun()
    expect(royaumeFixtures.entrance.box.alive).toBe(false)
    expect(game.fixtures!.state()).toBe("")
  })
})
