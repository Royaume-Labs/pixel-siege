import { describe, expect, it } from "vitest"
import type { Profile } from "@/engine/server/profile"
import { WEEKLY_BANK } from "@/data/quests"
import { ARMS } from "@/data/shop/arms"
import { fromServer, type PlayerFromServer } from "@/app/providers/from-server"

const nothing: PlayerFromServer = {
  kept: null,
  skins: null,
  wardrobe: { account: null, selling: false, owned: new Set() },
  savedGames: [],
  quests: null,
  account: null,
  balance: null,
}

const kept: Profile = {
  standing: { level: 27, prestige: 0, into: 100, needed: 900, ready: false },
  xpToday: { day: "2027-01-01", earned: 1850, softCap: 5000 },
  roy: { cap: 4400, share: 50, earnedToday: 100 },
  unlocks: { level: 27, weapons: [], mods: [], tunes: [], difficulties: [], features: [] },
  classes: [null, null, null],
  classSlot: 1,
  boosts: { stock: [], running: null },
  finishes: { owned: ["ember"], worn: "ember" },
}

describe("the player as the screens read him", () => {
  it("holds nothing and says nothing before the server answered", () => {
    const player = fromServer(nothing)

    expect(player.owned).toEqual({ pieces: [], skins: [], finishes: [], attachments: [] })
    expect(player.profile).toMatchObject({ name: "", roy: null, standing: { level: 0 } })
    expect(player.run).toBeNull()
    expect(player.quests.slots).toEqual([])
    expect(player.finishLoadout).toEqual({})
  })

  it("reads a held save as a run left where it was, with what the entry kept", () => {
    const player = fromServer({
      ...nothing,
      account: { id: "1", name: "Steellgold", avatarUrl: "" },
      balance: 4250,
      savedGames: [{ id: "g1", difficulty: "nightmare", wave: 47, score: 12480, kills: 612, savedAt: 5000 }],
    })

    expect(player.run).toMatchObject({
      id: "g1",
      difficulty: "nightmare",
      wave: 47,
      score: 12480,
      kills: 612,
      startedAt: 5000,
      players: [{ name: "Steellgold", host: true }],
    })
    expect(player.profile.roy).toBe(4250)

    // A difficulty the catalogue does not name is the normal one; an entry of before keeps no kills.
    const old = fromServer({ ...nothing, savedGames: [{ id: "g", difficulty: "impossible", wave: 3, score: 1, savedAt: 1 }] })
    expect(old.run).toMatchObject({ difficulty: "normal", kills: 0 })
  })

  it("keeps the standing as the server counts it, and wears the one finish of the game on every weapon", () => {
    const player = fromServer({ ...nothing, kept })

    expect(player.profile).toMatchObject({ standing: { level: 27, needed: 900 }, royCap: 4400, xpToday: { earned: 1850, softCap: 5000 } })
    expect(player.owned.finishes).toEqual(["ember"])
    expect(Object.keys(player.finishLoadout)).toEqual(ARMS.map(({ id }) => id))
    expect(Object.values(player.finishLoadout).every((finish) => finish === "ember")).toBe(true)
  })

  it("tells the weekly quests from the daily ones, and names none before the server drew", () => {
    const weekly = WEEKLY_BANK[0]
    const slots = [
      {
        id: "kills:zombie-runner:smg:town",
        kind: "kills" as const,
        tier: "easy" as const,
        label: "Des runners",
        progress: 10,
        goal: 60,
        xp: 150,
        roy: 100,
        done: false,
        claimed: false,
      },
      {
        id: weekly.id,
        kind: weekly.kind,
        tier: weekly.tier,
        label: weekly.label,
        progress: 0,
        goal: weekly.goal,
        xp: weekly.xp,
        roy: weekly.roy,
        done: false,
        claimed: false,
      },
    ]

    expect(fromServer({ ...nothing, quests: { open: true, opensAt: 1, series: 2, drawnAt: 100, endsAt: 200, slots } }).quests).toMatchObject({
      drawnAt: 100,
      endsAt: 200,
      slots: [{ cadence: "daily" }, { cadence: "weekly" }],
    })
  })

  it("lets everything be worn where nothing is sold, and only what was bought otherwise", () => {
    const account = { currency: "roy" as const, balance: 10, owned: ["gendarmerie-helmet"], gifts: [], equipped: {} }
    const sold = fromServer({ ...nothing, wardrobe: { account, selling: true, owned: new Set(["gendarmerie-helmet"]) } })
    expect(sold.owned.pieces).toEqual(["gendarmerie-helmet"])

    const free = fromServer({ ...nothing, wardrobe: { account, selling: false, owned: new Set() } })
    expect(free.owned.pieces.length).toBeGreaterThan(1)
  })
})
