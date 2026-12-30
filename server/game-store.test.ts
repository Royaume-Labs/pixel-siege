import { beforeEach, describe, expect, it } from "vitest"
import type { KillDetail } from "@/shared/types/telemetry"
import { MAX_GAMES, MAX_ROOMS, type ClassRow, type ProgressRow } from "./game-store.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("store")

describe.skipIf(!TEST_DATABASE_URL)("PostgreSQL store", () => {
  // Every test starts on an empty store, whatever the one before left.
  beforeEach(() => testing.empty())

  it("gives the least recently used game way when full", { timeout: 120_000 }, async () => {
    let at = 0
    const store = await testing.open({
      now: () => at,
    })

    const ids: string[] = []

    for (let index = 0; index < MAX_GAMES; index++) {
      at = index
      ids.push((await store.create("{}"))!)
    }

    at = MAX_GAMES
    const late = (await store.create("{}"))!

    // A full store makes room instead of refusing the save.
    expect(await store.read(ids[0]!)).toBeNull()
    expect(await store.read(ids[1]!)).toBe("{}")
    expect(await store.read(late)).toBe("{}")
    await store.close()
  })

  it("gives the least recently used room way when full", { timeout: 60_000 }, async () => {
    let at = 0
    const store = await testing.open({
      now: () => at,
    })

    for (let index = 0; index < MAX_ROOMS; index++) {
      at = index
      await store.saveRoom(`room-${index}`, "{}")
    }

    at = MAX_ROOMS
    await store.saveRoom("room-new", "{}")

    expect(await store.loadRoom("room-0")).toBeNull()
    expect(await store.loadRoom("room-1")).toBe("{}")
    expect(await store.loadRoom("room-new")).toBe("{}")
    await store.close()
  })

  it("keeps the maintenance switch across restarts", async () => {
    const store = await testing.open({ kept: true })

    expect(await store.maintenance()).toBe(false)
    await store.setMaintenance(true)
    await store.close()

    const reopened = await testing.open({ kept: true })
    expect(await reopened.maintenance()).toBe(true)
    await reopened.close()
  })

  it("counts the kills and the runs of every player, alone and in a squad apart", async () => {
    const store = await testing.open()

    await store.recordKills("discord:1", "solo", "zombie-standard", 7)
    await store.recordKills("discord:1", "solo", "zombie-standard", 3)
    await store.recordKills("discord:1", "solo", "zombie-runner", 5)
    await store.recordKills("discord:1", "multiplayer", "zombie-standard", 5)
    await store.recordKills("discord:2", "solo", "zombie-standard", 5)
    await store.recordRun("discord:1", "solo", 40, false)
    await store.recordRun("discord:1", "solo", 50, true)
    await store.recordRun("discord:1", "multiplayer", 400, false)
    await store.recordRun("discord:2", "solo", 99, false)

    // The whole game counts every mode together.
    expect(await store.telemetryTotals()).toEqual({ players: 2, runs: 4, victories: 1, kills: 25 })
    // A wave reached in a squad is not one reached alone.
    expect(await store.topKills(2, "solo")).toEqual([
      { player: "discord:1", kills: 15 },
      { player: "discord:2", kills: 5 },
    ])
    expect(await store.topKills(2, "multiplayer")).toEqual([{ player: "discord:1", kills: 5 }])
    expect(await store.topWaves(2, "solo")).toEqual([
      { player: "discord:2", wave: 99 },
      { player: "discord:1", wave: 50 },
    ])
    expect(await store.topWaves(2, "multiplayer")).toEqual([{ player: "discord:1", wave: 400 }])
    expect(await store.topVictories(1, "solo")).toEqual([{ player: "discord:1", victories: 1 }])
    // The board lists whoever played the mode, won or not.
    expect(await store.topVictories(1, "multiplayer")).toEqual([{ player: "discord:1", victories: 0 }])
    expect(await store.playerCounters("discord:1", "solo")).toEqual({ kills: 15, runs: 2, victories: 1, bestWave: 50 })
    expect(await store.playerCounters("discord:1", "multiplayer")).toEqual({ kills: 5, runs: 1, victories: 0, bestWave: 400 })
    // Where each stands among the Discord players of a mode: 1 is the first, 0 is nowhere yet.
    expect(await store.playerRanks("discord:1", "solo")).toEqual({ kills: 1, wave: 2, victories: 1 })
    expect(await store.playerRanks("discord:2", "solo")).toEqual({ kills: 2, wave: 1, victories: 2 })
    expect(await store.playerRanks("discord:3", "solo")).toEqual({ kills: 0, wave: 0, victories: 0 })
    await store.close()
  })

  it("keeps the wave a run stands on as it goes, and never less than the best", async () => {
    const store = await testing.open()

    // Said as the run goes: the counters of a run already there stay.
    await store.recordRun("discord:1", "solo", 3, false)
    await store.reachWave("discord:1", "solo", 5)
    await store.reachWave("discord:1", "solo", 4)
    expect(await store.playerCounters("discord:1", "solo")).toEqual({ kills: 0, runs: 1, victories: 0, bestWave: 5 })

    // Said before any run ended: the player counts, the runs do not.
    await store.reachWave("discord:2", "solo", 7)
    expect(await store.playerCounters("discord:2", "solo")).toEqual({ kills: 0, runs: 0, victories: 0, bestWave: 7 })
    expect(await store.telemetryTotals()).toMatchObject({ players: 2, runs: 1 })
    expect(await store.topWaves(1, "solo")).toEqual([{ player: "discord:2", wave: 7 }])

    // The end of the run keeps the best of what was said and of what it reached.
    await store.recordRun("discord:2", "solo", 7, false)
    expect(await store.playerCounters("discord:2", "solo")).toEqual({ kills: 0, runs: 1, victories: 0, bestWave: 7 })
    await store.close()
  })

  it("keeps the outfit worn and the portrait drawn by each player", async () => {
    let at = 0
    const store = await testing.open({
      now: () => (at += 10),
    })

    const picture = "data:image/png;base64,iVBORw0KGgo="

    expect(await store.wornLook("discord:1")).toBeNull()
    expect(await store.portrait("discord:1")).toBeNull()

    await store.wearLook("discord:1", "helmet_02,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01")
    await store.savePortrait("discord:1", picture)
    expect(await store.wornLook("discord:1")).toBe("helmet_02,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01")
    expect(await store.portrait("discord:1")).toEqual({ portrait: picture, at: 10 })

    // What is worn and drawn is replaced, never stacked.
    await store.wearLook("discord:1", "helmet_03,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01")
    await store.savePortrait("discord:1", "data:image/png;base64,other")
    expect(await store.wornLook("discord:1")).toBe("helmet_03,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01")
    expect(await store.portrait("discord:1")).toEqual({ portrait: "data:image/png;base64,other", at: 20 })
    await store.close()
  })

  it("keeps the kill details of a day, a player each, and forgets the old days", async () => {
    const store = await testing.open({
      now: () => Date.UTC(2026, 11, 28, 12),
    })

    const line: KillDetail = { kind: "zombie-standard", weapon: "pistol", zone: "military", critical: false, count: 2 }

    await store.recordKillDetails("2026-12-28", "discord:1", [line, { ...line, critical: true, count: 1 }])
    await store.recordKillDetails("2026-12-28", "discord:1", [line])
    await store.recordKillDetails("2026-12-28", "discord:2", [line])
    await store.recordKillDetails("2026-12-01", "discord:1", [line])

    expect(await store.killDetails("2026-12-28", "discord:1")).toEqual([
      { ...line, count: 4 },
      { ...line, critical: true, count: 1 },
    ])
    expect(await store.killDetails("2026-12-28", "nobody")).toEqual([])

    expect(await store.purgeKillDetails(7)).toBe(1)
    expect(await store.killDetails("2026-12-01", "discord:1")).toEqual([])
    expect(await store.killDetails("2026-12-28", "discord:2")).toEqual([line])
    await store.close()
  })

  it("keeps a gift as it is, taken or said, across a restart", async () => {
    const store = await testing.open({ kept: true })

    const player = "discord:1"

    await store.saveWardrobeGift(player, "roy", "bots:1")
    await store.saveWardrobeGift(player, "roy", "bots:2", true)
    expect(await store.wardrobeGifts(player, "roy")).toEqual(["bots:1"])
    expect(await store.wardrobeGiftsUnsaid(player, "roy")).toEqual(["bots:1"])

    // Given again at a start: a gift already there stays as it is.
    await store.saveWardrobeGift(player, "roy", "bots:2")
    expect(await store.wardrobeGifts(player, "roy")).toEqual(["bots:1"])

    await store.sayWardrobeGift(player, "roy", "bots:1")
    expect(await store.wardrobeGifts(player, "roy")).toEqual(["bots:1"])
    expect(await store.wardrobeGiftsUnsaid(player, "roy")).toEqual([])

    await store.takeWardrobeGift(player, "roy", "bots:1")
    expect(await store.wardrobeGifts(player, "roy")).toEqual([])
    await store.close()

    const reopened = await testing.open({ kept: true })
    expect(await reopened.wardrobeGifts(player, "roy")).toEqual([])
    expect(await reopened.wardrobeGiftsUnsaid(player, "roy")).toEqual([])
    await reopened.close()
  })

  it("keeps the skins, the worn ones and the ROY caps", async () => {
    const store = await testing.open()

    const row = { weapon: "rifle", skin: "sakura", price: 900, transaction: "tx-1", owned: false }

    expect(await store.saveSkin("discord:1", "roy", row)).toBe(true)
    expect(await store.skins("discord:1", "roy")).toEqual([row])
    // A refused payment goes, a bought skin stays.
    await store.dropSkin("discord:1", "roy", "rifle", "sakura")
    expect(await store.skins("discord:1", "roy")).toEqual([])
    await store.saveSkin("discord:1", "roy", { ...row, owned: true })
    await store.saveSkin("discord:1", "roy", row)
    expect(await store.skins("discord:1", "roy")).toEqual([{ ...row, owned: true }])
    await store.dropSkin("discord:1", "roy", "rifle", "sakura")
    expect(await store.skins("discord:1", "roy")).toEqual([{ ...row, owned: true }])

    const piece = { piece: "helmet-blue", price: 1200, transaction: "tx-2", owned: false }

    expect(await store.saveWardrobePiece("discord:1", "roy", piece)).toBe(true)
    expect(await store.wardrobe("discord:1", "roy")).toEqual([piece])
    await store.dropWardrobePiece("discord:1", "roy", "helmet-blue")
    expect(await store.wardrobe("discord:1", "roy")).toEqual([])
    await store.saveWardrobePiece("discord:1", "roy", { ...piece, owned: true })
    await store.dropWardrobePiece("discord:1", "roy", "helmet-blue")
    expect(await store.wardrobe("discord:1", "roy")).toEqual([{ ...piece, owned: true }])

    await store.wearSkin("discord:1", "rifle", "sakura")
    expect(await store.wornSkins("discord:1")).toEqual({ rifle: "sakura" })
    await store.wearSkin("discord:1", "rifle", null)
    expect(await store.wornSkins("discord:1")).toEqual({})

    await store.royEarn("2026-12-27", "discord:1", 100)
    await store.royEarn("2026-12-27", "discord:1", 50)
    expect(await store.royEarned("2026-12-27", "discord:1")).toBe(150)
    expect(await store.royEarned("2026-12-26", "discord:1")).toBe(0)
    expect(await store.royBudget("2026-12-27")).toBeNull()
    await store.roySpendBudget("2026-12-27", 1900)
    expect(await store.royBudget("2026-12-27")).toBe(1900)

    await store.royTrackRun("discord:1", 3, 3, 1000)
    expect(await store.royRun("discord:1")).toEqual({ tracked: 3, reached: 3, advancedAt: 1000, rewardedAt: 0 })
    await store.royRewardedAt("discord:1", 2000)
    await store.royTrackRun("discord:1", 2, 3, 1000)
    expect(await store.royRun("discord:1")).toEqual({ tracked: 2, reached: 3, advancedAt: 1000, rewardedAt: 2000 })
    expect(await store.royRun("discord:2")).toBeNull()

    await store.royRememberOrder("discord:1", "key", "tx")
    expect(await store.royOrder("discord:1")).toEqual({ key: "key", transaction: "tx" })
    await store.royForgetOrder("discord:1")
    expect(await store.royOrder("discord:1")).toBeNull()

    const paid = { transaction: "tx-4", player: "discord:1", item: "armory", price: 200, wave: 3, at: 1000 }

    await store.savePurchase(paid)
    expect(await store.purchase("tx-4")).toEqual({ ...paid, refundedAt: 0 })
    expect(await store.purchase("none")).toBeNull()
    expect(await store.setPurchaseRefunded("none", 1)).toBe(false)
    expect(await store.setPurchaseRefunded("tx-4", 2000)).toBe(true)
    expect(await store.purchase("tx-4")).toEqual({ ...paid, refundedAt: 2000 })
    await store.close()
  })

  it("keeps the progression, the boosts, the finishes, the classes and the replays of a player", async () => {
    let at = Date.UTC(2026, 11, 28, 12)
    const store = await testing.open({
      now: () => at,
    })

    const player = "discord:1"
    const fresh: ProgressRow = { xp: 1200, prestiges: 2, xpTodayDay: "2026-12-28", xpToday: 300, converted: false, classSlot: 1, reached: 40 }

    expect(await store.progress(player)).toBeNull()
    await store.saveProgress(player, fresh)
    // A row already converted is never converted again, whatever comes.
    await store.saveProgress(player, { ...fresh, xp: 1500, converted: true })
    await store.saveProgress(player, { ...fresh, converted: false, classSlot: 3, reached: 20 })
    expect(await store.progress(player)).toEqual({ ...fresh, classSlot: 3, converted: true })

    expect(await store.boosts(player)).toEqual([])
    expect(await store.boostRunning(player)).toBeNull()
    await store.addBoost(player, "xp-30", 2)
    await store.addBoost(player, "xp-30", 1)
    await store.addBoost(player, "xp-60", 1)
    expect(await store.boosts(player)).toEqual([
      { id: "xp-30", count: 3 },
      { id: "xp-60", count: 1 },
    ])
    // One at zero is forgotten.
    await store.addBoost(player, "xp-60", -1)
    expect(await store.boosts(player)).toEqual([{ id: "xp-30", count: 3 }])
    await store.startBoost(player, "xp-30", at + 30 * 60_000)
    expect(await store.boostRunning(player)).toEqual({ boost: "xp-30", endsAt: Date.UTC(2026, 11, 28, 12, 30) })
    await store.endBoost(player)
    expect(await store.boostRunning(player)).toBeNull()

    const finish = { finish: "ember", price: 0, transaction: "tx-crate", owned: true }

    expect(await store.saveFinish(player, "roy", finish)).toBe(true)
    expect(await store.finishes(player, "roy")).toEqual([finish])
    expect(await store.finishes(player, "test")).toEqual([])
    expect(await store.wornFinish(player)).toBeNull()
    await store.wearFinish(player, "ember")
    expect(await store.wornFinish(player)).toBe("ember")
    await store.wearFinish(player, null)
    expect(await store.wornFinish(player)).toBeNull()

    const kit: ClassRow = {
      slot: 1,
      name: "Nuit",
      main: {
        id: "sniper",
        rarity: 2,
        tunes: { damage: 3, pierce: 1 },
        attachments: { muzzle: "suppressor", stock: "heavy-stock" },
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
        attachments: {},
      },
    }

    expect(await store.classes(player)).toEqual([])
    await store.saveClass(player, kit)
    await store.saveClass(player, { ...kit, slot: 3 })
    expect(await store.classes(player)).toEqual([kit, { ...kit, slot: 3 }])
    // What is saved again replaces the levels and the attachments, it never adds to them.
    await store.saveClass(player, {
      ...kit,
      main: {
        ...kit.main,
        tunes: {},
        attachments: {},
      },
    })
    expect(await store.classes(player)).toEqual([
      {
        ...kit,
        main: {
          ...kit.main,
          tunes: {},
          attachments: {},
        },
      },
      { ...kit, slot: 3 },
    ])

    expect(await store.attachments(player, "roy")).toEqual([])
    await store.ownAttachment(player, "roy", { attachment: "scope-x4", price: 1800, transaction: "tx-2", owned: true })
    // Bought already: a row written again keeps it owned, and its first price.
    await store.ownAttachment(player, "roy", { attachment: "scope-x4", price: 1, transaction: "tx-3", owned: false })
    expect(await store.attachments(player, "roy")).toEqual([{ attachment: "scope-x4", price: 1, transaction: "tx-3", owned: true }])
    expect(await store.attachments(player, "test")).toEqual([])
    expect(await store.attachments("discord:2", "roy")).toEqual([])

    expect(await store.replayWave(player, 30)).toBe(1)
    expect(await store.replayWave(player, 30)).toBe(2)
    expect(await store.replayWave(player, 31)).toBe(1)
    expect(await store.replayWave("discord:2", 30)).toBe(1)

    expect(await store.shopOrder(player)).toBeNull()
    await store.shopRememberOrder(player, "crate:kingdom", "tx-1")
    expect(await store.shopOrder(player)).toEqual({ key: "crate:kingdom", transaction: "tx-1" })
    await store.shopForgetOrder(player)
    expect(await store.shopOrder(player)).toBeNull()
    await store.close()
  })

  it("keeps the progress and the games of a player", async () => {
    const store = await testing.open()

    await store.recordProgress("royaume", "discord:1", 7, false)
    await store.recordProgress("royaume", "discord:1", 3, false)
    await store.recordProgress("royaume", "discord:1", 500, true)
    await store.recordProgress("royaume", "discord:2", 7, false)
    expect(await store.chapterStats("royaume")).toEqual({
      players: 2,
      completed: 1,
      waves: [
        [7, 1],
        [500, 1],
      ],
    })

    const id = (await store.create('{"wave":4}'))!
    expect(await store.read(id)).toBe('{"wave":4}')
    expect(await store.update(id, '{"wave":5}')).toBe(true)
    expect(await store.read(id)).toBe('{"wave":5}')
    await store.remove(id)
    expect(await store.read(id)).toBeNull()
    expect(await store.update(id, "{}")).toBe(false)
    await store.close()
  })

  it("evicts the least recently used room however many calls come at once", { timeout: 120_000 }, async () => {
    let at = 0
    const store = await testing.open({
      now: () => at,
    })

    await Promise.all(
      Array.from({ length: MAX_ROOMS + 50 }, (_, index) => {
        at = index
        return store.saveRoom(`room-${index}`, "{}")
      }),
    )

    expect(await store.loadRoom("room-0")).toBeNull()
    expect(await store.loadRoom(`room-${MAX_ROOMS + 49}`)).toBe("{}")
    await store.close()
  })
})
