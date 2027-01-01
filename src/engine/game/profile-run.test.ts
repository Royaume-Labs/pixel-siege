import { describe, expect, it } from "vitest"
import { carriedOn, classKitOf, classWeaponNames, progressionKey } from "@/engine/game/profile-run"
import { unlocksAt } from "@/game/data/progression"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { Profile } from "@/engine/server/profile"

const TEN: AttachmentLoadout = {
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

/** A player of `level` whose class in use carries a main weapon with `attachments` and a Glock 17. */
const playerOf = (
  level: number,
  main: {
    id: string
    attachments?: AttachmentLoadout
  } = { id: "heavy-assault-rifle", attachments: TEN },
): Profile => ({
  standing: { level, prestige: 0, into: 0, needed: 100, ready: false },
  xpToday: { day: "2026-12-31", earned: 0, softCap: 5900 },
  roy: { cap: 1, share: 0.5, earnedToday: 0 },
  unlocks: unlocksAt(level),
  classes: [
    {
      slot: 1,
      name: "Classe 1",
      main: {
        id: main.id,
        rarity: 2,
        tunes: {},
        ...(main.attachments && { attachments: main.attachments }),
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
        attachments: { muzzle: "compensator" },
      },
    },
    null,
    null,
  ],
  classSlot: 1,
  boosts: {
    stock: [],
    running: null,
  },
  finishes: {
    owned: [],
    worn: null,
  },
})

describe("what the page lends the game of the profile", () => {
  it("gives the class of the next run with the attachments mounted on its weapons", () => {
    const kit = classKitOf(playerOf(27))!

    expect(kit.main.attachments).toEqual(TEN)
    expect(kit.side.attachments).toEqual({ muzzle: "compensator" })
    // A weapon mounted differently is another class for the game.
    expect(progressionKey(undefined, kit)).not.toBe(progressionKey(undefined, classKitOf(playerOf(27, { id: "heavy-assault-rifle" }))))
    expect(carriedOn(playerOf(27))("heavy-assault-rifle")).toEqual(TEN)
    expect(carriedOn(playerOf(27))("pistol")).toEqual({ muzzle: "compensator" })
    expect(carriedOn(playerOf(27))("shotgun")).toBeUndefined()
  })

  it("names the weapons the class carries into a run as the deployment says them: the class's own, a weapon the level does not open giving way to the starter of its slot", () => {
    expect(classWeaponNames(playerOf(27))).toEqual(["AK-47", "GLOCK 17"])
    // The AK-47 opens at level 16: a player of before carries the MP5 in its place.
    expect(classWeaponNames(playerOf(3))).toEqual(["MP5", "GLOCK 17"])
    // No class held, or no profile: nothing to say, and the deployment says the difficulty's own.
    expect(classWeaponNames(null)).toBeUndefined()
    expect(
      classWeaponNames({
        ...playerOf(27),
        classes: [null, null, null],
      }),
    ).toBeUndefined()
  })
})
