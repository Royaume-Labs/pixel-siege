import { describe, expect, it, vi } from "vitest"
import { weaponsAt } from "@/game/data/progression"
import { attachmentIn, canEnterMain, canEnterSide, className, DEFAULT_CLASS, isDefaultClass, mayMount, nameIn, rarityIn, slotLevel, tunesIn } from "./class-rules.ts"

// The MP5 and a GLOCK 17 redone with their parts: what each weapon takes is read there.
vi.mock("@/game/data/attachment-models.json", async () => ({ default: (await import("./test-attachment-style.ts")).ATTACHMENT_STYLE }))

describe("the rules of a class", () => {
  it("opens the second slot at level 10 and the third at 20, and no other", () => {
    expect([1, 2, 3].map(slotLevel)).toEqual([0, 10, 20])
    expect([0, 4, 2.5, "2", undefined].map(slotLevel)).toEqual([null, null, null, null, null])
  })

  it("starts every player with what level 0 opens: the submachine gun and the pistol", () => {
    expect(weaponsAt(0)).toEqual(["pistol", "smg"])
    expect(DEFAULT_CLASS).toEqual({
      slot: 1,
      name: "Classe 1",
      main: {
        id: "smg",
        rarity: 0,
        tunes: {},
        attachments: {},
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
        attachments: {},
      },
    })
    expect(isDefaultClass(DEFAULT_CLASS)).toBe(true)
    expect(
      isDefaultClass({
        ...DEFAULT_CLASS,
        main: {
          ...DEFAULT_CLASS.main,
          tunes: { damage: 1 },
        },
      }),
    ).toBe(false)
    expect(
      isDefaultClass({
        ...DEFAULT_CLASS,
        side: {
          ...DEFAULT_CLASS.side,
          attachments: { muzzle: "compensator" },
        },
      }),
    ).toBe(false)
    expect(
      isDefaultClass({
        ...DEFAULT_CLASS,
        side: { ...DEFAULT_CLASS.side, id: "axe" },
      }),
    ).toBe(false)
    expect(className(2)).toBe("Classe 2")
  })

  it("lets into a class what the level opens, and no sidearm in the big slot", () => {
    expect(canEnterMain("smg", 0)).toBe(true)
    expect(canEnterMain("rifle", 0)).toBe(false)
    expect(canEnterMain("rifle", 3)).toBe(true)
    // A pistol is a weapon of the small slot, whatever the level.
    expect(canEnterMain("pistol", 50)).toBe(false)
    expect(canEnterMain("nope", 50)).toBe(false)
    expect(canEnterSide("pistol", 0)).toBe(true)
    expect(canEnterSide("magnum-revolver", 10)).toBe(false)
    expect(canEnterSide("magnum-revolver", 11)).toBe(true)
    // Thrown by hand: a sidearm, but no weapon in play.
    expect(canEnterSide("grenade", 50)).toBe(false)
    expect(canEnterSide("smg", 50)).toBe(false)
  })

  it("takes the levels a weapon really has, up to the last", () => {
    expect(tunesIn(undefined, "pistol")).toEqual({})
    // A level of zero says none.
    expect(tunesIn({ damage: 0 }, "pistol")).toEqual({})
    expect(tunesIn({ damage: 2, magazine: 4 }, "pistol")).toEqual({ damage: 2, magazine: 4 })
    // A blade has no magazine, a firearm no critical blow.
    expect(tunesIn({ magazine: 1 }, "axe")).toBeNull()
    expect(tunesIn({ crit: 1 }, "pistol")).toBeNull()
    expect(tunesIn({ damage: 5 }, "pistol")).toBeNull()
    expect(tunesIn({ damage: 1.5 }, "pistol")).toBeNull()
    expect(tunesIn({ damage: "1" }, "pistol")).toBeNull()
    expect(tunesIn([1], "pistol")).toBeNull()
  })

  it("reads a rarity and a name as they can be true", () => {
    expect([0, 4, 5, -1, 1.5, "1"].map(rarityIn)).toEqual([0, 4, null, null, null, null])
    expect(nameIn("  Nuit  ")).toBe("Nuit")
    expect(nameIn("x".repeat(40))).toHaveLength(24)
    expect(nameIn("   ")).toBeNull()
    expect(nameIn(3)).toBeNull()
  })

  it("lets a player mount what their level opens or their ROY bought, on a weapon it is made for, and nothing else", () => {
    expect(mayMount("compensator", 3, [])).toBe(true)
    expect(mayMount("compensator", 2, [])).toBe(false)
    expect(mayMount("scope-x2", 50, [])).toBe(false)
    expect(mayMount("scope-x2", 0, ["scope-x2"])).toBe(true)
    expect(mayMount("nowhere", 50, ["nowhere"])).toBe(false)

    expect(attachmentIn("compensator", "smg", "muzzle", 3, [])).toBe("compensator")
    expect(attachmentIn("compensator", "smg", "muzzle", 2, [])).toBe("locked")
    expect(attachmentIn("scope-x2", "smg", "sight", 6, ["scope-x2"])).toBe("scope-x2")
    expect(attachmentIn("scope-x2", "smg", "sight", 6, [])).toBe("locked")
    expect(attachmentIn("drum-magazine", "smg", "magazine", 1, ["drum-magazine"])).toBe("drum-magazine")
    // The handgun takes what is made for it, at the level that opens it.
    expect(attachmentIn("red-dot-sight", "pistol", "sight", 9, [])).toBe("red-dot-sight")
    expect(attachmentIn("red-dot-sight", "pistol", "sight", 8, [])).toBe("locked")
    // A fire mod goes as the others: a trigger job on the handgun at its level, a burst selector on the submachine gun for its ROY.
    expect(attachmentIn("trigger-job", "pistol", "fire", 13, [])).toBe("trigger-job")
    expect(attachmentIn("trigger-job", "pistol", "fire", 12, [])).toBe("locked")
    expect(attachmentIn("match-trigger", "smg", "fire", 0, ["match-trigger"])).toBe("match-trigger")
    // Not made for the weapon: a heavy stock on a submachine gun, a drum on a pistol, a sight on a launcher, anything on a model not redone.
    expect(attachmentIn("heavy-stock", "smg", "stock", 50, ["heavy-stock"])).toBeNull()
    expect(attachmentIn("drum-magazine", "pistol", "magazine", 50, ["drum-magazine"])).toBeNull()
    expect(attachmentIn("red-dot-sight", "rocket", "sight", 50, [])).toBeNull()
    expect(attachmentIn("compensator", "rifle", "muzzle", 50, ["compensator"])).toBeNull()
    expect(attachmentIn("trigger-job", "smg", "fire", 50, [])).toBeNull()
    // A mount that is not one, or anything but a name.
    expect(attachmentIn("compensator", "smg", "nowhere", 50, [])).toBeNull()
    expect(attachmentIn(null, "smg", "muzzle", 50, [])).toBeNull()
    expect(attachmentIn(["compensator"], "smg", "muzzle", 50, [])).toBeNull()
  })
})
