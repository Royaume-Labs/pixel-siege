import { describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { restoreKit } from "@/game/run/kit"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { unlocksAt } from "@/game/data/progression"
import { kitOf } from "@/game/systems/multiplayer/kit"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { parseSavedGame } from "@/shared/types/saved-game"

function run() {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
  })
  game.startRun()
  return game
}

describe("restoreKit", () => {
  it("keeps leveled mods and the workbench upgrades of a saved weapon", () => {
    const game = run()
    const rifle = game.weaponRegistry.require("rifle")
    const tunes = { damage: 4, magazine: 2, rate: 3, reload: 1 }
    const tags = { boughtWave: 2, boughtPrice: 1200 }

    expect(() =>
      restoreKit(game, {
        weapons: [{ id: "rifle", rarity: 2, mag: 70, ammo: 300, tunes, tags }],
        mods: ["bigmag:2", "hawk:2"],
        guard: 0,
      }),
    ).not.toThrow()

    const player = game.player!
    expect(player.mods).toEqual(["bigmag:2", "hawk:2"])

    const weapon = player.weaponry.current!
    expect(weapon.id).toBe("rifle")
    expect(weapon.tunes).toEqual(tunes)
    expect(weapon.tags).toEqual(tags)
    expect(weapon.rarityIdx).toBe(2)
    expect(weapon.magSize).toBe(weapon.magazine(player.mods))
    expect(weapon.ammoMax).toBe(Math.round((rifle.stats.ammoMax ?? 0) * 1.8))
    expect(weapon.mag).toBe(70)
    expect(weapon.ammo).toBe(300)
    game.endRun()
  })
})

describe("the kit of a run, saved and taken up", () => {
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
  /** A run started from a class customised on every mount of its weapon, as the home starts one. */
  const started = () => {
    const game = new Game({
      loop: { start: vi.fn(), stop: vi.fn() },
      world: createBoxWorld(),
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
          attachments: { muzzle: "compensator", side: "tactical-light" },
        },
      },
    })
    game.startRun()
    return game
  }

  it("is saved whole, and the run taken up from that save carries it all back", () => {
    const game = started()
    const first = game.player!.weaponry.weapons[MAIN_SLOT]!

    expect(first.attachments).toEqual(EVERY_MOUNT)

    // Saved as the browser sends it and read as the server and a resume do: through JSON, checked on arrival.
    const saved = parseSavedGame(JSON.parse(JSON.stringify({ seed: game.seed, difficulty: "normal", wave: 1, score: 0, ...kitOf(game.player!) })))

    expect(saved?.weapons[0]?.attachments).toEqual(EVERY_MOUNT)

    // Taken up: the same weapon, its attachments, and the magazine they give it.
    restoreKit(game, saved!)
    const back = game.player!.weaponry.current!
    expect(back.id).toBe("heavy-assault-rifle")
    expect(back.attachments).toEqual(EVERY_MOUNT)
    expect(back.magSize).toBe(first.magSize)
    expect(game.player!.weaponry.weapons[1]!.attachments).toEqual({ muzzle: "compensator", side: "tactical-light" })
    game.endRun()
  })

  it("gives a run saved before any attachment a weapon with none: the loadout it started with", () => {
    const game = started()

    restoreKit(game, {
      weapons: [{ id: "heavy-assault-rifle", rarity: 2, mag: 30, ammo: 240 }],
      mods: [],
      guard: 0,
    })
    expect(game.player!.weaponry.current!.attachments).toEqual({})
    game.endRun()
  })
})
