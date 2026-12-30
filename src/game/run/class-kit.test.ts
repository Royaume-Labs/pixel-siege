import { describe, expect, it, vi } from "vitest"
import { EVERYTHING_OPEN } from "@/game/data/unlocks"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { MODS } from "@/game/data/mods"
import { unlocksAt, weaponsAt } from "@/game/data/progression"
import { TUNES } from "@/game/data/stations"
import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import { GAME_STATES } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { classWeapons } from "@/game/run/kit"

const createGame = (options: ConstructorParameters<typeof Game>[0] = {}) =>
  new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    ...options,
  })

const KIT = {
  main: {
    id: "heavy-assault-rifle",
    rarity: 2,
    tunes: { damage: 2 },
  },
  side: {
    id: "magnum-revolver",
    rarity: 1,
    tunes: { crit: 1 },
  },
}

describe("the class of the player", () => {
  it("gives its main weapon in the large slot and its sidearm in the small one, with what was bought for them", () => {
    const game = createGame({
      profile: { unlocks: unlocksAt(14) },
      classKit: KIT,
    })

    game.startRun()
    const [main, side] = game.player!.weaponry.weapons

    expect(main!.id).toBe("heavy-assault-rifle")
    expect(main!.rarityIdx).toBe(2)
    expect(main!.tunes).toEqual({ damage: 2 })
    expect(main!.mag).toBe(main!.magSize)
    expect(side!.id).toBe("magnum-revolver")
    expect(side!.rarityIdx).toBe(1)
    expect(side!.tunes).toEqual({ crit: 1 })
    expect(game.player!.weaponry.curW).toBe(MAIN_SLOT)
    expect(game.classKit).toEqual(KIT)
  })

  it("gives way to the weapons of level 0 for a weapon that is not open, or a sidearm that is not one", () => {
    const level0 = unlocksAt(0)

    expect(classWeapons(KIT, level0)).toEqual([
      { id: "smg", rarity: 0 },
      { id: "pistol", rarity: 0 },
    ])
    expect(
      classWeapons(
        {
          main: { id: "smg", rarity: 3 },
          side: { id: "rifle", rarity: 0 },
        },
        level0,
      ),
    ).toEqual([
      { id: "smg", rarity: 3 },
      { id: "pistol", rarity: 0 },
    ])
    expect(
      classWeapons(
        {
          main: { id: "pistol", rarity: 1 },
          side: { id: "pistol", rarity: 1 },
        },
        level0,
      ),
    ).toEqual([
      { id: "smg", rarity: 0 },
      { id: "pistol", rarity: 1 },
    ])
    expect(weaponsAt(0)).toEqual(["pistol", "smg"])

    const game = createGame({
      profile: { unlocks: level0 },
      classKit: KIT,
      loadout: ["rifle", "pistol"],
    })
    game.startRun()

    expect(game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["smg", "pistol"])
    expect(game.player!.weaponry.weapons[SIDE_SLOT]!.tunes).toEqual({})
  })

  it("starts with the loadout of the run as before without a class", () => {
    const game = createGame({
      profile: { unlocks: unlocksAt(0) },
      loadout: ["rifle", "pistol"],
    })
    game.startRun()

    expect(game.classKit).toBeNull()
    expect(game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["rifle", "pistol"])
    expect(game.player!.weaponry.weapons[0]!.rarityIdx).toBe(0)
    expect(game.player!.weaponry.weapons[0]!.tunes).toEqual({})
  })

  it("answers the main weapon that is no more the one of the class, during the run and once it ended", () => {
    const game = createGame({
      profile: { unlocks: unlocksAt(14) },
      classKit: KIT,
    })
    expect(game.runClassChange()).toBeNull()

    game.startRun()
    expect(game.runClassChange()).toBeNull()

    game.player!.weaponry.giveWeapon(game.weaponRegistry, "rifle", { rarityIdx: 3 })
    expect(game.runClassChange()).toEqual({ id: "rifle", rarity: 3 })

    game.endRun()
    expect(game.state).toBe(GAME_STATES.END)
    expect(game.player).toBeNull()
    expect(game.runClassChange()).toEqual({ id: "rifle", rarity: 3 })

    // The next run ends with the weapon of the class: nothing to ask.
    game.returnToMenu()
    game.startRun()
    expect(game.runClassChange()).toBeNull()
    game.endRun()
    expect(game.runClassChange()).toBeNull()
  })

  it("asks nothing without a class", () => {
    const game = createGame()
    game.startRun()
    game.player!.weaponry.giveWeapon(game.weaponRegistry, "rifle")
    game.endRun()

    expect(game.runClassChange()).toBeNull()
  })
})

describe("a player without a profile", () => {
  it("changes progression on a live game, for the next run only", () => {
    const OTHER = {
      main: { id: "smg", rarity: 3 },
      side: { id: "pistol", rarity: 1 },
    }
    const game = createGame({
      profile: { unlocks: unlocksAt(14) },
      classKit: KIT,
    })
    game.startRun()
    const weapons = game.player!.weaponry.weapons

    game.setProgression({ unlocks: unlocksAt(0) }, OTHER)
    expect(game.unlocks).toBe(unlocksAt(0))
    expect(game.classKit).toEqual(OTHER)
    expect(game.runUnlocks).toBe(unlocksAt(14))
    expect(game.runClassKit).toEqual(KIT)

    // The run under way keeps its kit, its unlocks, its loot and its class change.
    expect(game.player!.weaponry.weapons).toEqual(weapons)
    expect(weapons[MAIN_SLOT]!.id).toBe("heavy-assault-rifle")
    expect(game.runClassChange()).toBeNull()

    for (let i = 0; i < 200; i++) {
      const chest = game.loot!.addChest(i, 0, true, "royal")
      expect(unlocksAt(14).weapons).toContain(chest.content.weaponId)
    }

    game.player!.weaponry.giveWeapon(game.weaponRegistry, "sniper")
    expect(game.runClassChange()).toEqual({ id: "sniper", rarity: 0 })

    // The next run takes the new ones.
    game.endRun()
    game.returnToMenu()
    game.startRun()
    expect(game.runUnlocks).toBe(unlocksAt(0))
    expect(game.runClassKit).toEqual(OTHER)
    expect(game.runClassChange()).toBeNull()
    expect(game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["smg", "pistol"])
    expect(game.player!.weaponry.weapons[MAIN_SLOT]!.rarityIdx).toBe(3)
    const chest = game.loot!.addChest(0, 0, true, "royal")
    expect(weaponsAt(0)).toContain(chest.content.weaponId)

    // Absent, each is left as it is.
    game.endRun()
    game.returnToMenu()
    game.startRun("NEXT", {
      profile: { unlocks: unlocksAt(20) },
    })
    expect(game.runUnlocks).toBe(unlocksAt(20))
    expect(game.runClassKit).toEqual(OTHER)
    game.setProgression(undefined, null)
    expect(game.classKit).toBeNull()
    expect(game.unlocks).toBe(unlocksAt(20))
    game.endRun()
  })
  it("has everything open, and the run starts as before", () => {
    const game = createGame()
    const { unlocks } = game

    expect(unlocks).toBe(EVERYTHING_OPEN)
    expect([...unlocks.weapons].sort()).toEqual(Object.keys(KINGDOM_ARMS).sort())
    expect([...unlocks.mods].sort()).toEqual(MODS.map(({ id }) => id).sort())
    expect([...unlocks.tunes].sort()).toEqual(Object.keys(TUNES).sort())
    expect(unlocks.difficulties).toContain("nightmare")
    expect(unlocks.features).toEqual(unlocksAt(50).features)

    game.startRun()
    expect(game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual([...DIFFICULTIES.normal.start])
  })

  it("has the unlocks of their level with a profile", () => {
    expect(
      createGame({
        profile: { unlocks: unlocksAt(3) },
      }).unlocks,
    ).toBe(unlocksAt(3))
  })
})

describe("the attachments of a class", () => {
  it("come on the weapon they are mounted on, and change what it does through its levels", () => {
    const game = createGame({
      profile: { unlocks: unlocksAt(14) },
      classKit: { ...KIT, main: { ...KIT.main, attachments: { muzzle: "suppressor", magazine: "extended-magazine" } } },
    })

    game.startRun()
    const main = game.player!.weaponry.weapons[MAIN_SLOT]!

    expect(main.id).toBe("heavy-assault-rifle")
    expect(main.attachments).toEqual({ muzzle: "suppressor", magazine: "extended-magazine" })
    expect(main.tunes).toEqual({ damage: 2 })
    // Two levels of damage bought, one taken off by the suppressor; the precision and the magazine gained, the reload slowed.
    expect(main.effective).toEqual({ damage: 1, accuracy: 1, magazine: 2, reload: -1 })
    // The 45 of a rare AK-47, a third more with the extended magazine, full.
    expect(main.magSize).toBe(60)
    expect(main.mag).toBe(60)
    // A weapon of the class without attachments keeps its levels alone.
    expect(game.player!.weaponry.weapons[SIDE_SLOT]!.attachments).toEqual({})
    expect(game.player!.weaponry.weapons[SIDE_SLOT]!.effective).toEqual({ crit: 1 })
  })

  it("fall away with the weapon they were on when the level no longer opens it", () => {
    const kit = { ...KIT, main: { ...KIT.main, attachments: { muzzle: "suppressor" } } }

    expect(classWeapons(kit, unlocksAt(14))[0]).toMatchObject({ attachments: { muzzle: "suppressor" } })
    expect(classWeapons(kit, unlocksAt(0))[0]).toEqual({ id: "smg", rarity: 0 })
  })
})
