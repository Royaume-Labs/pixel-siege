import { describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import type { ClassKit } from "@/game/core/game-options"
import { restoreKit } from "@/game/run/kit"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { unlocksAt } from "@/game/data/progression"
import { kitOf } from "@/game/systems/multiplayer/kit"
import { parkedPlayer } from "@/game/systems/multiplayer/checkpoint"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { parseSavedGame } from "@/shared/types/saved-game"

const run = () => {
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
  /** A run started from a class, customised on every mount of its weapon unless `classKit` says otherwise, as the home starts one. */
  const started = (classKit: ClassKit | null | undefined = undefined) => {
    const game = new Game({
      loop: { start: vi.fn(), stop: vi.fn() },
      world: createBoxWorld(),
      profile: { unlocks: unlocksAt(27) },
      classKit: classKit ?? {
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

  it("taken up again, wears the attachments the class wears that day: ten on a run saved without any, none with a class wearing none, the weapons as the run had them", () => {
    // Taken up by a class wearing ten: a run from before the attachments gets the ten on its AK-47, and the drum they give, the rounds kept within; its pistol as it wears it.
    const ten = started()
    restoreKit(ten, {
      weapons: [
        { id: "heavy-assault-rifle", rarity: 1, mag: 20, ammo: 150 },
        { id: "pistol", rarity: 0, mag: 7, ammo: 30 },
      ],
      mods: [],
      guard: 0,
    })
    const mods = ten.player!.mods
    const [main, side] = ten.player!.weaponry.weapons

    expect(main!.id).toBe("heavy-assault-rifle")
    expect(main!.rarityIdx).toBe(1)
    expect(main!.attachments).toEqual(EVERY_MOUNT)
    expect(main!.magSize).toBe(main!.magazine(mods))
    expect(main!.magSize).toBeGreaterThan(30)
    expect(main!.mag).toBe(20)
    expect(main!.ammo).toBe(150)
    expect(side!.attachments).toEqual({ muzzle: "compensator", side: "tactical-light" })

    // A checkpoint taken from then on carries them.
    expect(parkedPlayer(ten.player!).kit?.weapons[MAIN_SLOT]!.attachments).toEqual(EVERY_MOUNT)
    ten.endRun()

    // A weapon the class does not hold wears none, though the save mounted some: a shotgun found in the run in place of the main weapon.
    const found = started()
    restoreKit(found, {
      weapons: [
        {
          id: "shotgun",
          rarity: 0,
          mag: 6,
          ammo: 24,
          attachments: { side: "laser" },
        },
        { id: "pistol", rarity: 0, mag: 7, ammo: 30 },
      ],
      mods: [],
      guard: 0,
    })
    expect(found.player!.weaponry.current!.id).toBe("shotgun")
    expect(found.player!.weaponry.current!.attachments).toEqual({})
    found.endRun()

    // Taken up by a class wearing none: none anywhere, the magazine the weapon's own, the rounds of a drum kept within it.
    const bare = started({
      main: {
        id: "heavy-assault-rifle",
        rarity: 2,
        tunes: {},
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
      },
    })
    restoreKit(bare, {
      weapons: [{ id: "heavy-assault-rifle", rarity: 1, mag: 50, ammo: 150, attachments: EVERY_MOUNT }],
      mods: [],
      guard: 0,
    })
    const rifle = bare.player!.weaponry.current!

    expect(rifle.attachments).toEqual({})
    expect(rifle.magSize).toBe(rifle.magazine(bare.player!.mods))
    expect(rifle.mag).toBe(rifle.magSize)
    bare.endRun()
  })
})
