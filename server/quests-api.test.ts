import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { cumulativeXp, royCap } from "@/game/data/progression"
import { FAMILIES, QUESTS_BY_ID } from "@/game/data/quests/bank"
import { questPaysRoy } from "@/game/data/quests/quests"
import type { Quest } from "@/game/data/quests/quests"
import type { QuestClaim, QuestSlot, QuestsAnswer } from "@/shared/types/quests"
import type { KillDetail } from "@/shared/types/telemetry"
import { createBank, type RoyConfig } from "./bank.ts"
import { createProfileApi, type Profile } from "./profile-api.ts"
import { createQuestsApi } from "./quests-api.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"
import { createTelemetryApi } from "./telemetry-api.ts"

const testing = testStore("quests-api")
const servers: Server[] = []
const DAY = 24 * 60 * 60 * 1000
const MEMBER = "discord:1"
/** The ROY a level 1 player may still earn in a day: the cap of the level, under the bank ceiling. */
const beforeCap = () => Math.min(12_000, royCap(1, 0))
const START = Date.UTC(2026, 11, 30, 12)
/** The ROY a level 1 player gets of a reward: its face value, under the cap of the level. */
const paid = (reward: number) => Math.min(reward, beforeCap())
const ROY: RoyConfig = { apiKey: "key", url: "http://bank.test", dailyReward: 12_000, bankShare: 0.5 }

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** The APIs of the progression on one server, a clock of their own, a bank that notes its payouts. */
const start = async ({ at = START, kept = false, roy = ROY as RoyConfig | null } = {}) => {
  const store = await testing.open({ kept })
  const clock = { at }
  const payouts: {
    transactionID: string
    amount: number
  }[] = []
  const send: typeof fetch = async (input, init) => {
    const path = new URL(String(input)).pathname

    if (path === "/bank") return new Response(JSON.stringify({ balance: 1_000_000 }), { status: 200 })
    if (path === "/bank/payouts") {
      payouts.push(
        JSON.parse(String(init?.body)) as {
          transactionID: string
          amount: number
        },
      )
      return new Response(JSON.stringify({ balance: 5 }), { status: 200 })
    }
    return new Response("", { status: 404 })
  }
  const userOf = (request: { headers: { cookie?: string } }) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null)
  const queue = createQueue()
  const profile = createProfileApi(store, userOf, true, {
    queue,
    now: () => clock.at,
    currency: "roy",
    onWaveCleared: (player, report) => quests.reports.waveCleared(player, report),
  })
  const quests = createQuestsApi(store, userOf, true, profile, {
    bank: createBank(store, roy, { fetch: send }),
    queue,
    now: () => clock.at,
  })

  const telemetry = createTelemetryApi(store, userOf, true, quests.reports)
  const server = createServer((request, response) => {
    if (telemetry(request, response) || profile.handle(request, response) || quests.handle(request, response)) return
    response.writeHead(404).end()
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  const post = async (path: string, body: object, type = "application/json", member = true) =>
    fetch(url + path, {
      method: "POST",
      headers: { ...(member && { Cookie: "member" }), "Content-Type": type },
      body: JSON.stringify(body),
    })
  const get = async (path: string, member = true) => fetch(url + path, { headers: member ? { Cookie: "member" } : {} })

  /** The kills of a wave, said to the telemetry. */
  const kills = (details: KillDetail[]) =>
    post("/api/telemetry/kills", { kills: Object.fromEntries(details.map((d) => [d.kind, d.count])), details, mode: "solo" })
  /** A wave cleared, then the run going on to the next: what the profile and the quests are told. */
  const wave = (number: number, difficulty = "normal") => post("/api/profile/xp", { wave: number, difficulty, kills: 0 })
  const runEnded = (number: number) => post("/api/telemetry/runs", { wave: number, victory: false, mode: "solo" })
  const list = async (): Promise<QuestsAnswer> => (await (await get("/api/profile/quests")).json()) as QuestsAnswer
  const claim = async (id: string) => {
    const response = await post("/api/profile/quests/claim", { quest: id })

    const body = (await response.json()) as QuestClaim & { error?: string }
    return { status: response.status, body }
  }
  const readProfile = async (): Promise<Profile> => (await (await get("/api/profile")).json()) as Profile
  /** The player has reached `wave` once the game counted it, after their profile was converted empty. */
  const reached = async (waveNumber: number) => {
    await readProfile()
    await store.recordRun(MEMBER, "solo", waveNumber, false)
  }
  /** The XP of the player, written straight: a standing to start a test from. */
  const standingAt = async (xp: number) => {
    await readProfile()
    const row = (await store.progress(MEMBER))!

    await store.saveProgress(MEMBER, { ...row, xp })
  }
  /** A kill that feeds `quest`, or none of it with `none`. */
  const killFor = (quest: Quest, count: number, none = false): KillDetail => {
    const family = quest.family && FAMILIES[quest.family][0]

    return {
      kind: none ? (quest.zombie ? "zombie-bony" : "zombie-standard") : (quest.zombie ?? "zombie-standard"),
      weapon: none ? "katana" : (quest.weapon ?? family ?? "smg"),
      zone: none ? (quest.zone === "forest" ? "town" : "forest") : (quest.zone ?? "town"),
      critical: quest.kind === "critical-kills" ? !none : true,
      count,
    }
  }
  /** Enough kills to reach the goal of a quest of kills, split in lines a report takes. */
  const feed = async (slot: QuestSlot) => {
    const quest = QUESTS_BY_ID.get(slot.id)!
    let left = slot.goal - slot.progress

    while (left > 0) {
      const count = Math.min(left, 400)

      await kills([killFor(quest, count)])
      left -= count
    }
  }

  /** Brings a quest to its goal, as its kind asks: kills, waves of a share, a tune bought. */
  const finish = async (slot: QuestSlot) => {
    const quest = QUESTS_BY_ID.get(slot.id)!

    if (slot.kind === "tune-level") {
      const held = (await store.classes(MEMBER))[0]!

      await store.saveClass(MEMBER, {
        ...held,
        main: {
          ...held.main,
          tunes: { [quest.stat!]: slot.goal },
        },
      })
      return
    }
    if (slot.kind === "wave-family") {
      await reached(8)
      await runEnded(7)
      for (let won = 0; won < slot.goal; won++) {
        await kills([killFor(quest, 30)])
        await wave(7, quest.difficulty)
      }
      return
    }
    await feed(slot)
  }

  /** The next draw that holds an unfinished quest of one of `kinds`, at `tier` when said, paying ROY or not when said. */
  const drawnOf = async (kinds: readonly QuestSlot["kind"][], tier?: QuestSlot["tier"], pays?: boolean): Promise<QuestSlot> => {
    for (let day = 0; day < 90; day++) {
      const slot = (await list()).slots.find(
        (held) => kinds.includes(held.kind) && held.tier === (tier ?? held.tier) && (pays === undefined || held.roy > 0 === pays) && !held.done,
      )

      if (slot) return slot
      clock.at += DAY
    }
    throw new Error(`No quest of kinds ${kinds.join(", ")} in ninety days`)
  }

  return { store, clock, payouts, post, get, kills, wave, runEnded, list, claim, readProfile, reached, standingAt, killFor, feed, finish, drawnOf }
}

describe.skipIf(!TEST_DATABASE_URL)("the quests", () => {
  it("stay shut under the first level, and say what opens them", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })

    expect(await game.list()).toEqual({
      open: false,
      opensAt: 1,
      series: 0,
      drawnAt: null,
      endsAt: null,
      slots: [],
    })
    expect((await game.post("/api/profile/quests/claim", { quest: "kills::smg" })).status).toBe(403)
    expect((await game.get("/api/profile/quests", false)).status).toBe(401)
    expect((await game.post("/api/profile/quests/claim", {}, "text/plain")).status).toBe(415)
    await game.store.close()
  })

  it("draw three quests at the first level, one of each tier, that a second start changes nothing to", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })
    const { store } = game

    await game.standingAt(cumulativeXp(1))
    const first = await game.list()

    expect(first.open).toBe(true)
    expect(first.slots.map(({ tier }) => tier)).toEqual(["easy", "medium", "hard"])
    expect(new Set(first.slots.map(({ id }) => id)).size).toBe(3)
    expect(new Set(first.slots.map(({ kind }) => kind)).size).toBe(3)
    expect(first.drawnAt).toBe(START)
    expect(first.endsAt).toBe(START + DAY)
    for (const slot of first.slots) {
      expect(slot).toMatchObject({ progress: 0, done: false, claimed: false })
      expect(slot.goal).toBeGreaterThanOrEqual(1)
      expect(slot.label).toContain(String(slot.goal))
      // A player who killed nothing is asked for no zombie, nor a weapon their level does not open.
      expect(QUESTS_BY_ID.get(slot.id)?.zombie, slot.id).toBeUndefined()
    }
    expect(await game.list()).toEqual(first)
    await store.close()

    // Another server on the same base: the series is the same, nothing is drawn again.
    const again = await start({ kept: true, roy: null })

    expect(await again.list()).toEqual(first)
    expect((await again.store.questDraws(MEMBER)).map(({ quest }) => quest)).toEqual(first.slots.map(({ id }) => id))
    await again.store.close()
  })

  it("count a kill once, finish a quest at its goal, and say it once", { timeout: 120_000 }, async () => {
    const game = await start()
    const { store } = game

    await game.standingAt(cumulativeXp(1))
    const slot = await game.drawnOf(["kills"])
    const quest = QUESTS_BY_ID.get(slot.id)!

    // A kill that feeds nothing of the quest counts for nothing.
    expect((await game.kills([game.killFor(quest, 3, true)])).status).toBe(204)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(0)

    expect((await game.kills([game.killFor(quest, 7)])).status).toBe(204)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(7)

    // Past the goal the quest is done, and its progress stays at the goal.
    await game.feed(slot)
    const done = (await game.list()).slots.find(({ id }) => id === slot.id)!

    expect(done).toMatchObject({ progress: done.goal, done: true, claimed: false })
    await game.kills([game.killFor(quest, 50)])
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(done.goal)

    // The wave that goes on says the quest finished, once: the notice is not said twice.
    await game.reached(5)
    const first = await (await game.wave(4)).json()

    expect(first.quests).toEqual([done.label])
    expect(await (await game.wave(5)).json()).not.toHaveProperty("quests")
    expect((await store.questDraws(MEMBER)).find(({ quest: id }) => id === slot.id)!.saidAt).toBe(game.clock.at)
    await store.close()
  })

  it("pay a claim once: the XP through the ledger, the ROY under the cap of the level", { timeout: 120_000 }, async () => {
    const game = await start()
    const { store } = game

    await game.standingAt(cumulativeXp(1))
    const slot = await game.drawnOf(["kills"], "easy", true)

    expect((await game.claim(slot.id)).status).toBe(409)

    await game.feed(slot)
    const done = (await game.list()).slots.find(({ id }) => id === slot.id)!
    const taken = await game.claim(slot.id)

    expect(taken.status).toBe(200)
    expect(done.roy).toBeGreaterThan(0)
    expect(taken.body).toMatchObject({
      xp: done.xp,
      roy: paid(done.roy),
      slot: { id: done.id, claimed: true },
      levelUps: [],
    })
    expect((await store.progress(MEMBER))!.xp).toBe(cumulativeXp(1) + done.xp)
    expect((await game.readProfile()).xpToday.earned).toBe(done.xp)
    expect(await store.royEarned(new Date(game.clock.at).toISOString().slice(0, 10), "1")).toBe(paid(done.roy))
    expect(game.payouts).toEqual([
      {
        transactionID: `quest:1:${(await store.questDraws(MEMBER)).at(-1)!.series}:${done.id}`,
        discordID: "1",
        amount: paid(done.roy),
        reason: expect.any(String),
      },
    ])

    // Once taken, a claim gives nothing again, whatever comes.
    const again = await game.claim(slot.id)

    expect(again.status).toBe(409)
    expect(again.body.error).toBe("claimed")
    expect((await store.progress(MEMBER))!.xp).toBe(cumulativeXp(1) + done.xp)
    expect(game.payouts).toHaveLength(1)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.claimed).toBe(true)
    expect((await game.claim("kills::nowhere")).status).toBe(404)
    expect((await game.post("/api/profile/quests/claim", { quest: 5 })).status).toBe(404)
    await store.close()
  })

  it("lose an unfinished quest after 24 hours, and draw another series", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })
    const { store } = game

    await game.standingAt(cumulativeXp(1))
    const first = await game.list()
    const quest = QUESTS_BY_ID.get(first.slots[0]!.id)!
    const partial = first.slots[0]!

    await game.kills([game.killFor(quest, 3)])
    expect((await game.list()).slots[0]!.progress).toBe(Math.min(3, partial.goal))

    // A minute before the end, the series is the same.
    game.clock.at += DAY - 60_000
    expect((await game.list()).slots.map(({ id }) => id)).toEqual(first.slots.map(({ id }) => id))

    game.clock.at += 120_000
    const next = await game.list()

    expect(next.series).toBe(1)
    expect(next.drawnAt).toBe(game.clock.at)
    expect(next.slots).toHaveLength(3)
    expect(next.slots.every(({ progress }) => progress === 0)).toBe(true)
    // Nothing is carried over, and no quest comes back within thirty days.
    expect(next.slots.some(({ id }) => first.slots.some(({ id: old }) => old === id))).toBe(false)
    expect((await store.questDraws(MEMBER)).filter(({ series }) => series === 0)).toHaveLength(3)
    await store.close()
  })

  it("draw a new series once every quest is claimed", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })

    await game.standingAt(cumulativeXp(1))
    const first = await game.list()

    // A series all claimed gives way at once: the unfinished ones are lost.
    for (const slot of first.slots) {
      if (slot.kind === "kills") {
        await game.feed(slot)
        const claimed = await game.claim(slot.id)

        expect(claimed.status, `${slot.id} ${slot.kind} ${JSON.stringify(claimed.body)}`).toBe(200)
      }
    }
    expect((await game.list()).series).toBe(0)

    for (const slot of first.slots.filter(({ kind }) => kind !== "kills")) {
      const quest = QUESTS_BY_ID.get(slot.id)!

      if (slot.kind === "tune-level") {
        const held = (await game.store.classes(MEMBER))[0]!

        await game.store.saveClass(MEMBER, {
          ...held,
          main: {
            ...held.main,
            tunes: { [quest.stat!]: slot.goal },
          },
        })
      } else if (slot.kind === "critical-kills") {
        await game.feed(slot)
      } else {
        await game.reached(8)
        // The kills fed to the other quests belong to no wave: the run is closed before the waves asked.
        await game.runEnded(7)
        for (let won = 0; won < slot.goal; won++) {
          await game.kills([game.killFor(quest, 30)])
          await game.wave(7, quest.difficulty)
        }
      }
      expect((await game.claim(slot.id)).status).toBe(200)
    }

    const next = await game.list()

    expect(next.series).toBe(1)
    expect(next.slots.every(({ progress }) => progress === 0)).toBe(true)
    expect((await game.claim(first.slots[0]!.id)).status).toBe(404)
    await game.store.close()
  })

  it("win a wave quest on the share of the kills of that wave, in a run that goes on", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })
    const { store } = game

    await game.standingAt(cumulativeXp(2))
    await game.reached(8)
    const slot = await game.drawnOf(["wave-family"])
    const quest = QUESTS_BY_ID.get(slot.id)!

    // A wave of fewer than twenty kills proves no share.
    await game.kills([game.killFor(quest, 19)])
    await game.wave(7, quest.difficulty)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(0)

    // A wave under another difficulty is not the one asked.
    await game.kills([game.killFor(quest, 30)])
    await game.wave(7, quest.difficulty === "easy" ? "normal" : "easy")
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(0)

    // A run lost in the middle of a wave counts its kills for no wave.
    await game.kills([game.killFor(quest, 30)])
    await game.runEnded(7)
    await game.wave(7, quest.difficulty)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(0)

    // A share under 80 % wins nothing; the wave counts for each quest it feeds, once.
    await game.kills([
      game.killFor(quest, 79),
      game.killFor(quest, 21, true),
    ])
    await game.wave(7, quest.difficulty)
    expect((await game.list()).slots.find(({ id }) => id === slot.id)!.progress).toBe(0)

    for (let won = 0; won < slot.goal; won++) {
      await game.kills([game.killFor(quest, 40)])
      expect(await (await game.wave(7, quest.difficulty)).json()).not.toHaveProperty("error")
    }
    const done = (await game.list()).slots.find(({ id }) => id === slot.id)!

    expect(done).toMatchObject({ progress: slot.goal, done: true })
    // The tally of the wave is emptied behind: the next wave starts from nothing.
    expect(await store.questTally(MEMBER)).toMatchObject({ total: 0 })
    await store.close()
  })

  it("read a tune-level quest off the classes, and pay it as a medium quest", { timeout: 120_000 }, async () => {
    const game = await start()
    const { store } = game

    await game.standingAt(cumulativeXp(7))
    const slot = await game.drawnOf(["tune-level"])
    const held = (await store.classes(MEMBER))[0]!

    expect(slot.roy).toBe(250)
    expect(questPaysRoy(QUESTS_BY_ID.get(slot.id)!, slot.tier)).toBe(true)

    // A level under the one asked is progress, not the end.
    await store.saveClass(MEMBER, {
      ...held,
      main: {
        ...held.main,
        tunes: { [QUESTS_BY_ID.get(slot.id)!.stat!]: slot.goal - 1 },
      },
    })
    expect(await game.list()).toMatchObject({ slots: expect.arrayContaining([expect.objectContaining({ id: slot.id, progress: slot.goal - 1, done: false })]) })
    await store.saveClass(MEMBER, {
      ...held,
      main: {
        ...held.main,
        tunes: { [QUESTS_BY_ID.get(slot.id)!.stat!]: slot.goal },
      },
    })
    expect(await game.list()).toMatchObject({ slots: expect.arrayContaining([expect.objectContaining({ id: slot.id, progress: slot.goal, done: true })]) })
    expect((await game.claim(slot.id)).status).toBe(200)
    expect(await store.royEarned(new Date(game.clock.at).toISOString().slice(0, 10), "1")).toBe(250)
    await store.close()
  })

  it("pay the ROY at face value under the cap of the level, and nothing to a quest that gives XP alone", { timeout: 120_000 }, async () => {
    const game = await start()
    const { store } = game

    await game.standingAt(cumulativeXp(1))
    // A hard quest that pays 500 ROY: the cap of level 1 keeps 200 of it.
    const paying = await game.drawnOf(["kills", "critical-kills", "wave-family"], "hard", true)

    // 500 ROY, 1 000 for a critical kill: the cap of level 1 keeps 200 either way.
    expect(paying.roy).toBeGreaterThanOrEqual(500)
    expect(questPaysRoy(QUESTS_BY_ID.get(paying.id)!, "hard")).toBe(true)
    await game.finish(paying)
    const taken = await game.claim(paying.id)

    expect(taken.status).toBe(200)
    expect(taken.body.xp).toBe(paying.xp)
    expect(taken.body.roy).toBe(Math.min(paying.roy, beforeCap()))
    expect(await store.royEarned(new Date(game.clock.at).toISOString().slice(0, 10), "1")).toBe(Math.min(paying.roy, beforeCap()))
    expect(game.payouts.at(-1)!.amount).toBe(Math.min(paying.roy, beforeCap()))

    // A quest of XP alone: no line at the bank, the XP all the same.
    const alone = await game.drawnOf(["kills", "critical-kills", "wave-family"], "easy", false)

    expect(alone.roy).toBe(0)
    await game.finish(alone)
    const payouts = game.payouts.length
    const xpOnly = await game.claim(alone.id)

    expect(xpOnly.status).toBe(200)
    expect(xpOnly.body).toMatchObject({ xp: alone.xp, roy: 0 })
    expect(game.payouts).toHaveLength(payouts)
    await store.close()
  })

  it("hold a fourth quest at level 45, and refuse a stranger", { timeout: 120_000 }, async () => {
    const game = await start({ roy: null })

    await game.standingAt(cumulativeXp(45))
    await game.store.recordKills(MEMBER, "solo", "zombie-runner", 500)
    // A weapon tuned twice opens the quests of tuned waves, and its rarity the levels of workbench above two.
    const held = (await game.store.classes(MEMBER))[0]!
    await game.store.saveClass(MEMBER, {
      ...held,
      main: {
        ...held.main,
        rarity: 2,
        tunes: { damage: 2 },
      },
    })
    const fourth = await game.list()

    expect(fourth.slots).toHaveLength(4)
    expect(new Set(fourth.slots.map(({ kind }) => kind)).size).toBe(4)
    expect(fourth.slots.map(({ tier }) => tier)).toEqual(["easy", "medium", "hard", "hard"])
    // A player who never reached a wave is never asked for a wave number: the goal is a share of the first one.
    expect(fourth.slots.every(({ goal }) => goal >= 1)).toBe(true)
    await game.store.close()
  })
})
