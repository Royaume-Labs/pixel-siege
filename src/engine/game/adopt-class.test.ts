// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { adoptSavedClass, adoptedKitOf } from "@/engine/game/adopt-class"
import type { Profile } from "@/engine/server/profile"

const game = {
  seed: "S",
  difficulty: "normal",
  wave: 3,
  score: 0,
  weapons: [
    {
      id: "rifle",
      rarity: 2,
      mag: 10,
      ammo: 20,
      tunes: { damage: 1 },
    },
    { id: "pistol", rarity: 0, mag: 8, ammo: 8 },
    { id: "shotgun", rarity: 1, mag: 2, ammo: 4 },
  ],
  mods: [],
  guard: 0,
}

const classes = (main: string) =>
  [
    {
      slot: 1,
      name: "Classe 1",
      main: {
        id: main,
        rarity: 0,
        tunes: {},
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
      },
    },
    null,
    null,
  ] as Profile["classes"]

const profileOf = (main: string): Profile => ({
  standing: { level: 0, prestige: 0, into: 0, needed: 500, ready: false },
  xpToday: { day: "", earned: 0, softCap: 5000 },
  roy: { cap: 200, share: 0, earnedToday: 0 },
  unlocks: {
    level: 0,
    weapons: [],
    mods: [],
    tunes: [],
    difficulties: [],
    features: [],
  },
  classes: classes(main),
  classSlot: 1,
  boosts: {
    stock: [],
    running: null,
  },
  finishes: {
    owned: [],
    worn: null,
  },
  attachments: {
    owned: [],
  },
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

test("the kit of a saved game: the big weapon, the sidearm and their levels", () => {
  expect(adoptedKitOf(game)).toEqual({
    main: { id: "rifle", rarity: 2 },
    side: { id: "pistol", rarity: 0 },
    tunes: {
      rifle: { damage: 1 },
      pistol: {},
    },
  })
  expect(adoptedKitOf({ ...game, weapons: game.weapons.slice(0, 1) })).toBeNull()
})

test("adopts the kit of the last saved game once, and never twice", async () => {
  const calls: unknown[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(url)

      if (url === "/api/games/g1") return Response.json(game)

      return Response.json({}, { status: init?.method === "POST" ? 409 : 200 })
    }),
  )
  const adopt = vi.fn(async () => false as const)
  const saves = [{ id: "g1", difficulty: "normal", wave: 3, score: 0, savedAt: 1 }]
  const profile = profileOf("smg")

  await adoptSavedClass(profile, saves, adopt)
  expect(calls).toEqual(["/api/games/g1"])
  expect(adopt).toHaveBeenCalledWith({
    main: { id: "rifle", rarity: 2 },
    side: { id: "pistol", rarity: 0 },
    tunes: {
      rifle: { damage: 1 },
      pistol: {},
    },
  })

  // A second read sends nothing, even to a server that answers 409.
  await adoptSavedClass(profile, saves, adopt)
  expect(adopt).toHaveBeenCalledTimes(1)
})

test("a player who took a class keeps it, and a player without a save adopts nothing", async () => {
  vi.stubGlobal("fetch", vi.fn())
  const adopt = vi.fn(async () => null)

  await adoptSavedClass(profileOf("rifle"), [{ id: "g1", difficulty: "normal", wave: 3, score: 0, savedAt: 1 }], adopt)
  await adoptSavedClass(profileOf("smg"), [], adopt)
  expect(adopt).not.toHaveBeenCalled()
})
