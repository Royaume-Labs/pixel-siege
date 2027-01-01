import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

// No image loader in Node: a skin file loads as a texture that remembers its file.
vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>()

  return {
    ...actual,
    TextureLoader: class {
      loadAsync(url: string) {
        return Promise.resolve(new actual.Texture(url))
      }
    },
  }
})

import * as THREE from "three"
import { DROP } from "@/game/data/drop"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { COMMON_SKIN, skinFile, skinsOf } from "@/game/data/skins"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { World } from "@/game/world/world"
import { Game } from "@/game/core/game"
import { PLAYER_EVENTS } from "@/game/entities/player/player-state"
import { CameraManager } from "@/game/render/camera-manager"
import type { Renderer } from "@/game/render/renderer"
import { SceneManager } from "@/game/render/scene-manager"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import type { PlayerWeaponView } from "@/game/render/weapon-view"
import { createBoxWorld, createStubInput } from "@/game/systems/player/player-test-world"
import { hudReport } from "@/game/run/hud-report"
import type { InputSystem } from "@/game/systems/input/input-system"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const kingdomRun = (skippable: boolean, extra: Partial<ConstructorParameters<typeof Game>[0]> = {}) => {
  const game = new Game({ world: new World({ generator: mapForMode(DEFAULT_MODE) }), ...extra })
  game.startRun("kingdom", {
    drop: { skippable },
  })
  game.startWaves()
  return game
}

const advance = (game: Game, seconds: number) => {
  for (let t = 0; t < seconds; t += 0.05) game.update(0.05)
}

/** Seconds from the jump of a lone player to their canopy: up, to the door, out, then the fall. */
const TO_CANOPY = DROP.standUp + ((128 - DROP.line.front) / 16) * (1 / DROP.run) + DROP.jumpExit + DROP.freefall
/** Cabin time at which the local player hangs under the canopy. */
const CANOPY = DROP.solo.autoJump + TO_CANOPY
const FLIGHT = DROP.opening.again + CANOPY + DROP.canopy + DROP.touchdown + DROP.standUp + 4

// The whole kingdom is built and minutes of flight are simulated: slow under load.
describe("arrival in a run", { timeout: 30_000 }, () => {
  it("starts with an assault rifle in hand and a pistol", () => {
    const { weaponry } = kingdomRun(false).player!
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["rifle", "pistol"])
    expect(weaponry.curW).toBe(MAIN_SLOT)
  })

  it("holds the first wave until the player has landed and passed the gate", () => {
    const game = kingdomRun(false)
    advance(game, DROP.opening.first + DROP.solo.autoJump)
    expect(game.progression!.phase).toBe("idle")
    expect(game.player!.position.y).toBeGreaterThan(50)
    advance(game, DROP.freefall + DROP.canopy + DROP.wavesAfter + DROP.standUp + 4)
    // On the ground, outside the gate: the wave waits there for the squad.
    expect(game.progression!.phase).toBe("idle")
    expect(game.player!.position.y).toBeLessThan(5)
    expect(game.player!.isFirstPersonView()).toBe(true)
    expect(hudReport(game).gate).toEqual({ seconds: null })

    const { resumeInside } = mapForMode(DEFAULT_MODE)
    Object.assign(game.player!.position, { x: resumeInside.x, z: resumeInside.z })
    advance(game, 0.2)
    expect(game.progression!.phase).toBe("fighting")
    expect(game.world.map!.fixtures!.entranceOpen).toBe(false)
  })

  it("cannot be skipped the first time", () => {
    const game = kingdomRun(false)
    game.arrival.skip()
    advance(game, 1)
    expect(game.progression!.phase).toBe("idle")
  })

  it("lands the player at once when skipped, the wave waiting at the gate", () => {
    const game = kingdomRun(true)
    game.arrival.skip()
    advance(game, 0.2)
    expect(game.player!.position.y).toBeLessThan(5)
    expect(game.arrival.underway).toBe(false)
    expect(game.progression!.phase).toBe("idle")

    const { resumeInside } = mapForMode(DEFAULT_MODE)
    Object.assign(game.player!.position, { x: resumeInside.x, z: resumeInside.z })
    advance(game, 0.2)
    expect(game.progression!.phase).toBe("fighting")
  })

  it("switches the view with its key under the canopy, and only there", () => {
    const input = createStubInput()
    const game = kingdomRun(true, { input: input as unknown as InputSystem })
    const views: string[] = []
    game.events.on(PLAYER_EVENTS.VIEW_CHANGED, ({ view }: { view: string }) => views.push(view))
    const player = game.player!

    // On board, the key changes nothing.
    advance(game, DROP.opening.again + 1)
    const aboard = player.view
    input.pressed.add(INPUT_ACTIONS.TOGGLE_VIEW)
    game.update(0.05)
    expect(player.view).toBe(aboard)
    expect(views).toEqual([])

    // Hanging: the choice of the player, said as on the ground.
    advance(game, CANOPY - 1 + 2)
    expect(game.arrival.hud()!.stage).toBe("canopy")
    input.pressed.add(INPUT_ACTIONS.TOGGLE_VIEW)
    game.update(0.05)
    expect(player.view).not.toBe(aboard)
    expect(game.viewMode).toBe(player.view)
    expect(views).toEqual([player.view])

    // On the ground, the run goes on in that view.
    advance(game, FLIGHT - DROP.opening.again - CANOPY - 1)
    expect(game.arrival.done).toBe(true)
    expect(player.view).toBe(game.viewMode)
  })

  it("hides the hands while the soldier flies, and shows them again on the ground", () => {
    const game = kingdomRun(false)
    const { group, update, grenade } = weaponStandIn()
    game.views.weapon = { group, update, grenade, dispose: vi.fn() } as unknown as PlayerWeaponView

    advance(game, DROP.opening.first + DROP.solo.autoJump + 10)
    expect(game.arrival.hud()!.stage).toBe("canopy")
    expect(group.visible).toBe(false)
    expect(update).not.toHaveBeenCalled()

    // The waves start at the touchdown: the run must not have the time to end.
    advance(game, TO_CANOPY - 10 + DROP.canopy + DROP.touchdown + 1)
    expect(game.arrival.done).toBe(true)
    expect(group.visible).toBe(true)
    expect(update).toHaveBeenCalled()
  })
})

/** A weapon view that only remembers what the arrival and the run ask of it. */
const weaponStandIn = () => {
  const group = new THREE.Group()
  group.visible = true
  return {
    group,
    update: vi.fn(),
    grenade: vi.fn(),
  }
}

describe("the hands of a run", () => {
  it("wear the skin the game was given before the run", async () => {
    const skin = skinsOf("rifle").find(({ id, glow }) => id !== COMMON_SKIN && !glow)!
    const sceneManager = new SceneManager()
    const cameraManager = new CameraManager()
    cameraManager.resize(16, 9)
    const game = new Game({
      world: createBoxWorld(),
      sceneManager,
      cameraManager,
      modelFactory: pipeline.modelFactory,
      assetManager: pipeline.assetManager,
      renderer: { render: vi.fn(), resize: vi.fn(), dispose: vi.fn() } as unknown as Renderer,
      loop: { start: vi.fn(), stop: vi.fn() },
    })

    // As the page does: the skins are the game's before the run starts.
    game.setSkins({ rifle: skin.id })
    game.startRun("kingdom")
    const weapon = game.views.weapon!

    await vi.waitFor(() => expect(weapon.held?.object.parent).toBeTruthy(), { timeout: 20_000 })

    const files: string[] = []
    weapon.held!.object.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) files.push(String((mesh.material as THREE.MeshStandardMaterial).map?.source.data))
    })
    expect(files.length).toBeGreaterThan(0)
    expect(new Set(files)).toEqual(new Set([skinFile("rifle", skin.id)]))

    game.dispose()
  })
})
