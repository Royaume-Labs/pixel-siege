import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import type { Renderer } from "@/game/render/renderer"
import { CameraManager } from "@/game/render/camera-manager"
import { SceneManager } from "@/game/render/scene-manager"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"
import { unlocksAt } from "@/game/data/progression"
import type { InputSystem } from "@/game/systems/input/input-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const EVERY_MOUNT = {
  sight: "scope-x2",
  muzzle: "suppressor",
  barrel: "long-barrel",
  underbarrel: "vertical-grip",
  magazine: "drum-magazine",
  "rear-grip": "weighted-grip",
  stock: "folding-stock",
  side: "laser",
  fire: "burst-selector",
  buttplate: "recoil-pad",
}

/** A game with the views of a run and the real models, started from a class customised on every mount of its weapon: as the home starts one. */
const started = () => {
  const sceneManager = new SceneManager()
  const cameraManager = new CameraManager()
  cameraManager.resize(16, 9)
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    renderer: { render: vi.fn(), resize: vi.fn(), dispose: vi.fn() } as unknown as Renderer,
    sceneManager,
    cameraManager,
    assetManager: pipeline.assetManager,
    modelFactory: pipeline.modelFactory,
    world: createBoxWorld(),
    input: {
      isDown: () => false,
      consumeWheelSteps: () => 0,
      consumeWeaponSlot: () => null,
      wasPressed: () => false,
      consumeLook: (out = { x: 0, y: 0 }) => out,
      endFrame: vi.fn(),
      attach: vi.fn(),
      setActive: vi.fn(),
      dispose: vi.fn(),
    } as unknown as InputSystem,
    profile: { unlocks: unlocksAt(27) },
    classKit: {
      main: {
        id: "heavy-assault-rifle",
        rarity: 2,
        tunes: { damage: 1 },
        attachments: EVERY_MOUNT,
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
        attachments: { muzzle: "compensator", magazine: "extended-magazine" },
      },
    },
  })
  game.startRun()
  return game
}

/** The attachments and the parts of the base a view shows, by their names. */
const shownOf = (root: { traverse: (visit: (node: { name: string }) => void) => void }) => {
  const names: string[] = []
  root.traverse((node) => names.push(node.name))
  return names.filter((name) => /^(ATTACHMENT|PART)_/.test(name)).sort()
}

/** What a view shows once the models it asked for have arrived. */
const settled = async (game: Game, rounds = 6) => {
  for (let at = 0; at < rounds; at++) {
    game.views.updatePlayer(1 / 60)
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return {
    first: shownOf(game.views.weapon!.group),
    third: shownOf(game.views.character!.group),
  }
}

const AK = (id: string) => `ATTACHMENT_AK47_${id.toUpperCase().replaceAll("-", "_")}`

describe("what a run shows of the weapons of its class", () => {
  it("shows in the hands and on the soldier every attachment mounted on the main weapon, and on the sidearm once in hand", async () => {
    const game = started()
    await Promise.all([game.views.weaponReady, game.views.characterReady])

    expect(game.player!.weaponry.weapons[MAIN_SLOT]!.attachments).toEqual(EVERY_MOUNT)

    const main = await settled(game)
    const mounted = Object.values(EVERY_MOUNT).map(AK).sort()
    // Every part of the base gives way to the attachment mounted in its place: none stays.
    for (const names of [main.first, main.third]) {
      expect(names.filter((name) => name.startsWith("ATTACHMENT_"))).toEqual(mounted)
      expect(names.filter((name) => name.startsWith("PART_"))).toEqual([])
    }

    // The sidearm in hand: its compensator and its extended magazine in place of its muzzle cap and its magazine, the parts no attachment replaces kept; in the hands and on the soldier.
    game.player!.weaponry.select(SIDE_SLOT)
    game.events.emit(WEAPON_EVENTS.SWITCHED, { player: game.player, weaponId: "pistol", index: SIDE_SLOT, silent: false })
    const side = await settled(game)
    for (const names of [side.first, side.third]) {
      expect(names.filter((name) => name.startsWith("ATTACHMENT_"))).toEqual(["ATTACHMENT_GLOCK17_COMPENSATOR", "ATTACHMENT_GLOCK17_EXTENDED_MAGAZINE"])
      expect(names.filter((name) => name.startsWith("PART_"))).toEqual(["PART_GLOCK17_GRIP", "PART_GLOCK17_SIGHTS", "PART_GLOCK17_TRIGGER"])
    }

    game.endRun()
    game.dispose()
  })

  it("shows them again in the run played again from the menu: the class is the same", async () => {
    const game = started()
    await game.views.weaponReady
    game.endRun()
    game.returnToMenu()

    game.startRun()
    await game.views.weaponReady
    const again = await settled(game, 3)

    expect(game.player!.weaponry.current!.attachments).toEqual(EVERY_MOUNT)
    expect(again.first.filter((name) => name.startsWith("ATTACHMENT_"))).toEqual(Object.values(EVERY_MOUNT).map(AK).sort())
    game.endRun()
    game.dispose()
  })
})
