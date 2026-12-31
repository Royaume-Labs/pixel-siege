import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { cumulativeXp, PRESTIGE_LEVELS, weaponsAt } from "@/game/data/progression"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { createProfileApi, type Profile } from "./profile-api.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("profile-api")
const servers: Server[] = []
const DAY = 24 * 60 * 60 * 1000
const MEMBER = "discord:1"

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** The APIs of the progression on one server, a clock of their own. */
const start = async (at = Date.UTC(2026, 11, 28, 12)) => {
  const store = await testing.open()

  const clock = { at }
  const profile = createProfileApi(store, (request) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null), true, {
    queue: createQueue(),
    now: () => clock.at,
    currency: "roy",
  })
  const server = createServer((request, response) => {
    if (!profile.handle(request, response)) response.writeHead(404).end()
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  const call = async (path: string, method = "GET", body?: object, type = "application/json", member = true) => {
    const response = await fetch(url + path, {
      method,
      headers: { ...(member && { Cookie: "member" }), ...(body && { "Content-Type": type }) },
      body: body && JSON.stringify(body),
    })
    return response
  }
  const post = (path: string, body: object, type?: string, member = true) => call(path, "POST", body, type, member)
  const read = async (): Promise<Profile> => (await call("/api/profile")).json()
  const xp = (wave: number, kills = 0, replayed = false, difficulty = "normal") => post("/api/profile/xp", { wave, kills, replayed, difficulty })
  /** The player has reached `wave` once the game counted it, after their profile was converted empty. */
  const reached = async (wave: number) => {
    await read()
    await store.recordRun(MEMBER, "solo", wave, false)
  }
  /** The XP of the player, written straight: a standing to start a test from. */
  const standingAt = async (xp: number, prestiges = 0) => {
    const row = (await store.progress(MEMBER))!

    await store.saveProgress(MEMBER, { ...row, xp, prestiges })
  }
  return { store, clock, call, post, read, xp, reached, standingAt }
}

describe.skipIf(!TEST_DATABASE_URL)("the profile", () => {
  it("refuses a stranger and a form sent by another site", async () => {
    const game = await start()

    expect((await game.call("/api/profile", "GET", undefined, "application/json", false)).status).toBe(401)
    expect((await game.call("/api/profile/prestige", "POST", {}, "application/json", false)).status).toBe(401)
    expect((await game.post("/api/profile/prestige", {}, "text/plain")).status).toBe(415)
    expect((await game.post("/api/profile/prestige", {})).status).toBe(409)
    expect((await game.call("/api/profile/nowhere", "POST", {})).status).toBe(404)
    await game.store.close()
  })

  it("converts what the game counted of a player into XP, once", async () => {
    const game = await start()

    const { store } = game

    for (let run = 0; run < 40; run++) await store.recordRun(MEMBER, "solo", 30, false)

    await store.recordKills(MEMBER, "solo", "zombie-standard", 6000)

    const first = await game.read()

    expect(first.standing).toEqual({ level: 8, prestige: 0, into: 11_600 - cumulativeXp(8), needed: 2100, ready: false })
    expect(first.xpToday).toEqual({ day: "2026-12-28", earned: 0, softCap: 5000 })
    expect(first.roy).toMatchObject({ earnedToday: 0 })
    expect(first.classes[0]).toMatchObject({
      slot: 1,
      main: { id: "smg", rarity: 0 },
      side: { id: "pistol", rarity: 0 },
    })
    expect(first.boosts).toEqual({
      stock: [],
      running: null,
    })
    expect(first.finishes).toEqual({
      owned: [],
      worn: null,
    })

    // More counters later change nothing: the conversion is made once.
    await store.recordRun(MEMBER, "solo", 300, false)
    expect((await game.read()).standing).toEqual(first.standing)
    expect((await store.progress(MEMBER))!.converted).toBe(true)
    await store.close()
  })

  it("gives the XP of a wave and of its kills, and says the levels passed", async () => {
    const game = await start()

    await game.reached(40)
    const first = await game.xp(30, 100)

    expect(await first.json()).toEqual({
      gained: 400,
      standing: { level: 0, prestige: 0, into: 400, needed: 500, ready: false },
      levelUps: [],
    })
    const second = await game.xp(31, 200)
    expect(await second.json()).toEqual({
      gained: 510,
      standing: { level: 1, prestige: 0, into: 410, needed: 700, ready: false },
      levelUps: [1],
    })
    expect((await game.read()).xpToday.earned).toBe(910)

    // The difficulty multiplies the wave and the kills alike.
    expect(await (await game.xp(32, 10, false, "easy")).json()).toMatchObject({ gained: Math.round(320 * 0.7) + Math.round(10 * 0.7) })
    await game.store.close()
  })

  it("refuses a wave never reached, too many kills and an unknown difficulty", async () => {
    const game = await start()

    await game.reached(12)
    expect(await (await game.xp(13)).json()).toEqual({ error: "unreached" })
    expect((await game.xp(12, 401)).status).toBe(400)
    expect((await game.xp(12, 5, false, "impossible")).status).toBe(400)
    expect((await game.xp(0)).status).toBe(400)
    expect((await game.xp(501)).status).toBe(400)
    expect((await game.read()).standing.into).toBe(0)
    await game.store.close()
  })

  it("knows a replay itself, whatever the body says", async () => {
    const game = await start()

    await game.reached(8)
    const gained = async (wave: number) => ((await (await game.xp(wave)).json()) as { gained: number }).gained

    // A wave cleared reaches the next one: the same wave again is one the player goes back to.
    expect(await gained(5)).toBe(50)
    expect(await gained(5)).toBe(25)
    expect(await gained(5)).toBe(Math.round(50 / 3))
    // A wave below is a replay too, even with the word of a first time.
    expect(await gained(4)).toBe(20)
    expect(await gained(4)).toBe(Math.round(40 / 3))
    // The next wave reached for the first time gives its whole XP.
    expect(await gained(6)).toBe(60)

    // The word of a replay on a wave never cleared changes nothing.
    expect(((await (await game.xp(7, 0, true)).json()) as { gained: number }).gained).toBe(70)
    await game.store.close()
  })

  it("shrinks the XP of a wave the player comes back to, until it gives nothing", async () => {
    const game = await start()

    await game.reached(30)
    expect(await (await game.xp(30)).json()).toMatchObject({ gained: 300 })

    const shares = [150, 100, 75, 60, 0, 0]
    const gained: number[] = []

    for (let replay = 0; replay < shares.length; replay++) gained.push(((await (await game.xp(30)).json()) as { gained: number }).gained)

    expect(gained).toEqual(shares)
    await game.store.close()
  })

  it("counts the XP of a day in full to the soft cap, then a quarter", async () => {
    const game = await start()

    await game.reached(30)
    // Nine waves in full to 4 860, then one that crosses the cap: its last 140 count in full, the rest a quarter.
    for (let wave = 10; wave < 19; wave++) await game.xp(wave, 400)

    expect((await game.read()).xpToday.earned).toBe(4860)
    expect(await (await game.xp(19, 400)).json()).toMatchObject({ gained: 253 })
    // What the day earned counts the quarter beyond the cap too.
    expect((await game.read()).xpToday.earned).toBe(5113)

    // The next UTC day starts over.
    game.clock.at += DAY
    expect((await game.read()).xpToday).toEqual({ day: "2026-12-29", earned: 0, softCap: 5000 })
    expect(await (await game.xp(20, 400)).json()).toMatchObject({ gained: 600 })
    await game.store.close()
  })

  it("earns as in Normal a difficulty the level does not open", async () => {
    const game = await start()

    await game.reached(40)
    // Hard opens at level 10: a beginner playing it online is paid as in Normal.
    expect(await (await game.xp(30, 10, false, "hard")).json()).toMatchObject({ gained: 310 })
    expect(await (await game.xp(31, 10, false, "nightmare")).json()).toMatchObject({ gained: 320 })
    await game.standingAt(cumulativeXp(10))
    expect(await (await game.xp(32, 10, false, "hard")).json()).toMatchObject({
      gained: Math.round(320 * DIFFICULTIES.hard.scoreMul) + Math.round(10 * DIFFICULTIES.hard.scoreMul),
    })
    expect(await (await game.xp(33, 10, false, "nightmare")).json()).toMatchObject({ gained: 340 })
    await game.store.close()
  })

  it("doubles the XP while a boost runs", async () => {
    const game = await start()

    await game.reached(40)
    expect(await (await game.xp(30, 10)).json()).toMatchObject({ gained: 310 })
    await game.store.startBoost(MEMBER, "xp-30", game.clock.at + 30 * 60_000)
    expect(await (await game.xp(31, 10)).json()).toMatchObject({ gained: 640 })

    // Past its end the boost is over, and forgotten.
    game.clock.at += 31 * 60_000
    expect((await game.read()).boosts.running).toBeNull()
    expect(await game.store.boostRunning(MEMBER)).toBeNull()
    expect(await (await game.xp(32, 10)).json()).toMatchObject({ gained: 330 })
    await game.store.close()
  })

  it("pays the first fall of the king his 500 XP times the difficulty, once, and counts the run it ends", async () => {
    const game = await start()
    const fall = (mode: "solo" | "multiplayer" = "solo") => game.post("/api/profile/xp", { wave: 500, kills: 0, difficulty: "easy", king: true, mode })

    await game.reached(500)
    // Easy: the wave gives 3 500, the king 350.
    expect(await (await fall()).json()).toMatchObject({ gained: 3850, counted: true })
    // The run counted: the one the helper recorded, lost at the last wave, and the one the king's fall ends.
    expect(await game.store.playerCounters(MEMBER, "solo")).toMatchObject({ runs: 2, victories: 1, bestWave: 500 })

    // Fallen again: the wave is a replay under the cap of the day, and the king gives nothing more.
    const again = await (await fall()).json()
    expect(again).not.toHaveProperty("counted")
    expect(again).toMatchObject({ gained: 1300 })

    // A king said in any other way is not read: no fall, no run counted.
    expect((await game.post("/api/profile/xp", { wave: 500, kills: 0, difficulty: "easy", king: "yes", mode: "solo" })).status).toBe(200)
    expect((await game.post("/api/profile/xp", { wave: 500, kills: 0, difficulty: "easy", king: true, mode: "co-op" })).status).toBe(200)
    expect(await game.store.playerCounters(MEMBER, "solo")).toMatchObject({ runs: 2, victories: 1 })
    await game.store.close()
  })

  it("goes prestigious only from the last level, and keeps the classes", async () => {
    const game = await start()

    await game.reached(30)
    await game.standingAt(cumulativeXp(PRESTIGE_LEVELS) - 1)
    expect((await game.post("/api/profile/prestige", {})).status).toBe(409)

    await game.standingAt(cumulativeXp(PRESTIGE_LEVELS) + 500)
    const ready = await game.read()

    expect(ready.standing).toEqual({ level: 50, prestige: 0, into: 500, needed: 0, ready: true })
    // At the last level, further XP only adds to what is earned beyond it.
    expect(await (await game.xp(30)).json()).toMatchObject({
      standing: { level: 50, into: 800, ready: true },
      levelUps: [],
    })

    const prestigious = await game.post("/api/profile/prestige", {})

    expect(await prestigious.json()).toMatchObject({
      standing: { level: 0, prestige: 1, into: 0, needed: 500, ready: false },
      classes: [
        {
          slot: 1,
          main: { id: "smg" },
          side: { id: "pistol" },
        },
        null,
        null,
      ],
      classSlot: 1,
    })
    await game.post("/api/profile/classes", {
      slot: 1,
      main: { id: "smg" },
    })
    expect(await (await game.post("/api/profile/prestige", {})).status).toBe(409)
    await game.store.close()
  })
})

describe.skipIf(!TEST_DATABASE_URL)("the classes", () => {
  /** The class of a slot a test knows to be filled. */
  const classOf = (profile: Profile, slot: number) => profile.classes[slot - 1]!

  it("adopts the kit of a player of before, once", async () => {
    const game = await start()

    const kit = {
      main: { id: "sniper", rarity: 2 },
      side: { id: "magnum-revolver", rarity: 1 },
      tunes: {
        sniper: { damage: 3 },
        rifle: { rate: 1 },
      },
    }

    expect(classOf(await game.read(), 1)).toMatchObject({
      main: { id: "smg" },
      side: { id: "pistol" },
    })
    // Locked weapons come with a kit: they are what the player already holds.
    const adopted = await game.post("/api/profile/adopt-class", kit)

    expect(adopted.status).toBe(200)
    expect(classOf(await adopted.json(), 1)).toEqual({
      slot: 1,
      name: "Classe 1",
      main: {
        id: "sniper",
        rarity: 2,
        tunes: { damage: 3 },
        attachments: {},
      },
      side: {
        id: "magnum-revolver",
        rarity: 1,
        tunes: {},
        attachments: {},
      },
    })
    // A second kit is refused: the class is the player's now.
    expect(await (await game.post("/api/profile/adopt-class", kit)).json()).toEqual({ error: "adopted" })
    await game.store.close()
  })

  it("refuses a kit that cannot be true", async () => {
    const game = await start()

    const kit = {
      main: { id: "sniper", rarity: 2 },
      side: { id: "pistol", rarity: 0 },
      tunes: {},
    }
    const refused = async (broken: object) => expect((await game.post("/api/profile/adopt-class", broken)).status).toBe(400)

    await refused({
      ...kit,
      main: { id: "nope", rarity: 0 },
    })
    await refused({
      ...kit,
      side: { id: "smg", rarity: 0 },
    })
    await refused({
      ...kit,
      side: { id: "grenade", rarity: 0 },
    })
    await refused({
      ...kit,
      main: { id: "sniper", rarity: 9 },
    })
    await refused({
      ...kit,
      main: { id: "sniper" },
    })
    await refused({
      ...kit,
      tunes: {
        sniper: { crit: 1 },
      },
    })
    await refused({
      ...kit,
      tunes: {
        sniper: { damage: 5 },
      },
    })
    // Nothing of what was refused was kept.
    expect(classOf(await game.read(), 1)).toMatchObject({
      main: { id: "smg" },
    })
    await game.store.close()
  })

  it("lets into a class what the level opens, and keeps what it holds", async () => {
    const game = await start()

    // A locked weapon is refused, a weapon out of play too.
    expect(
      (
        await game.post("/api/profile/classes", {
          slot: 1,
          main: { id: "rifle" },
        })
      ).status,
    ).toBe(403)
    expect(
      await (
        await game.post("/api/profile/classes", {
          slot: 1,
          main: { id: "sniper" },
        })
      ).json(),
    ).toEqual({ error: "locked" })
    expect(
      (
        await game.post("/api/profile/classes", {
          slot: 1,
          main: { id: "nope" },
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await game.post("/api/profile/classes", {
          slot: 1,
          side: { id: "smg" },
        })
      ).status,
    ).toBe(403)

    // The weapon held stays with its rarity, whatever comes with it, and a new one comes common.
    expect(
      classOf(
        await (
          await game.post("/api/profile/classes", {
            slot: 1,
            main: { id: "smg", rarity: 4 },
          })
        ).json(),
        1,
      ).main,
    ).toEqual({
      id: "smg",
      rarity: 0,
      tunes: {},
      attachments: {},
    })
    expect(
      classOf(
        await (
          await game.post("/api/profile/classes", {
            slot: 1,
            main: { id: "smg" },
          })
        ).json(),
        1,
      ).main,
    ).toEqual({
      id: "smg",
      rarity: 0,
      tunes: {},
      attachments: {},
    })

    // Levels come with a class only by the adopted kit, once, validated as it is: no route writes one for free.
    const adopted = await game.post("/api/profile/adopt-class", {
      main: { id: "smg", rarity: 0 },
      side: { id: "pistol", rarity: 0 },
      tunes: {
        smg: { damage: 2, rate: 1 },
        pistol: { damage: 1 },
        rifle: { damage: 4 },
      },
    })
    expect(classOf(await adopted.json(), 1)).toMatchObject({
      main: {
        tunes: { damage: 2, rate: 1 },
      },
      side: {
        tunes: { damage: 1 },
      },
    })
    expect(
      (
        await game.post("/api/profile/adopt-class", {
          main: { id: "smg", rarity: 0 },
          side: { id: "pistol", rarity: 0 },
          tunes: {
            smg: { damage: 4 },
          },
        })
      ).status,
    ).toBe(409)
    expect(
      (
        await game.post("/api/profile/tunes", {
          slot: 1,
          weapon: "main",
          tunes: { damage: 4 },
        })
      ).status,
    ).toBe(404)
    expect(classOf(await game.read(), 1).main.tunes).toEqual({ damage: 2, rate: 1 })

    await game.standingAt(cumulativeXp(1))
    expect(weaponsAt(1)).toContain("shotgun")

    // A weapon that changes takes no level with it; one that stays keeps its own.
    await game.store.close()
  })

  it("opens the second slot at level 10 and the third at 20", async () => {
    const game = await start()

    const kit = {
      main: { id: "smg" },
      side: { id: "pistol" },
    }

    expect(await (await game.post("/api/profile/classes", { slot: 2, ...kit })).json()).toEqual({ error: "locked" })
    await game.standingAt(cumulativeXp(10))
    expect(await (await game.post("/api/profile/classes", { slot: 3, ...kit })).json()).toEqual({ error: "locked" })

    // An empty slot takes a whole class, not half of one.
    expect(
      (
        await game.post("/api/profile/classes", {
          slot: 2,
          main: { id: "smg" },
        })
      ).status,
    ).toBe(400)
    const second = await game.post("/api/profile/classes", { slot: 2, ...kit })
    expect(classOf(await second.json(), 2)).toMatchObject({
      slot: 2,
      name: "Classe 2",
      main: { id: "smg" },
      side: { id: "pistol" },
    })

    const listed = await (await game.call("/api/profile/classes")).json()
    expect(listed.classes.map((held: Profile["classes"][number]) => held?.slot ?? null)).toEqual([1, 2, null])
    expect(listed.classSlot).toBe(1)

    expect(await (await game.post("/api/profile/class-slot", { slot: 3 })).json()).toEqual({ error: "empty" })
    expect((await (await game.post("/api/profile/class-slot", { slot: 2 })).json()).classSlot).toBe(2)
    expect((await game.post("/api/profile/class-slot", { slot: 9 })).status).toBe(400)
    // No level is written for free: the route is gone.
    expect(
      (
        await game.post("/api/profile/tunes", {
          slot: 2,
          weapon: "side",
          tunes: { damage: 1 },
        })
      ).status,
    ).toBe(404)
    await game.store.close()
  })

  it("keeps an anonymous player under their cookie where sign-in is not configured", async () => {
    const store = await testing.open()

    const profile = createProfileApi(store, () => null, false, { queue: createQueue(), currency: "test" })
    const server = createServer((request, response) => {
      if (!profile.handle(request, response)) response.writeHead(404).end()
    })
    servers.push(server)
    await new Promise<void>((resolve) => server.listen(0, resolve))
    const url = `http://localhost:${(server.address() as AddressInfo).port}`
    const first = await fetch(url + "/api/profile")

    const cookie = first.headers.get("set-cookie")!.split(";")[0]!

    expect(first.status).toBe(200)
    expect((await first.json()).classes[0]).not.toBeNull()

    await store.recordRun("anonymous:" + cookie.split("=")[1], "solo", 20, false)
    const again = await fetch(url + "/api/profile", {
      headers: { Cookie: cookie },
    })
    expect((await again.json()).classes[0]).not.toBeNull()

    // The wave reached under that id counts for that profile alone.
    const gained = await fetch(url + "/api/profile/xp", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ wave: 20, kills: 0, replayed: false, difficulty: "normal" }),
    })
    expect(await gained.json()).toMatchObject({ gained: 200 })
    expect(await store.progress("anonymous:" + cookie.split("=")[1])).toMatchObject({ xp: 200 })
    await store.close()
  })
})
