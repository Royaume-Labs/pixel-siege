import { readFileSync } from "node:fs"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { royCap } from "@/game/data/progression"
import { createBoostsApi } from "./boosts-api.ts"
import { createCratesApi } from "./crates-api.ts"
import { createDiscordAuth } from "./discord-auth.ts"
import { createDevProgressionApi } from "./dev-progression.ts"
import { createProfileApi, type Profile } from "./profile-api.ts"
import { createRoyApi, type RoyConfig } from "./roy.ts"
import { createShopTill } from "./shop-till.ts"
import { createSkinsApi } from "./skins-api.ts"
import { createStatsApi } from "./stats-api.ts"
import { createTelemetryApi } from "./telemetry-api.ts"
import { createTunesApi } from "./tunes-api.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"
import { createUpdateNotice } from "./update-notice.ts"
import { createWardrobeApi } from "./wardrobe-api.ts"

const testing = testStore("dev-progression")
const servers: Server[] = []
const MEMBER = "discord:1"
const AT = Date.UTC(2026, 11, 28, 12)
const DAY = "2026-12-28"
const REAL = "https://roy.leroyaume.fun"
const devBank: RoyConfig = { apiKey: "k", url: "https://dev-roy.leroyaume.fun", dailyReward: 15_000, bankShare: 0 }


afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A fake ROY bank that pays out what it is asked, and keeps count. */
function bank(balance = 100) {
  const state = {
    balance,
    payouts: [] as {
      transactionID: string
      discordID: string
      amount: number
      reason: string
    }[],
  }
  const send = (async (url: string, init: RequestInit) => {
    if (!init.body || !url.endsWith("/bank/payouts")) return Response.json({ balance: state.balance })

    const payout = JSON.parse(String(init.body))
    state.payouts.push(payout)
    state.balance += payout.amount
    return Response.json({ balance: state.balance })
  }) as unknown as typeof fetch
  return { state, send }
}

const userOf = (request: { headers: { cookie?: string } }) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null)

/** Listens to one handler and answers as the member, or as a stranger. */
async function listen(handle: (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse) => boolean) {
  const server = createServer((request, response) => {
    if (!handle(request, response)) response.writeHead(404).end()
  })
  servers.push(server)
  await new Promise<void>((done) => server.listen(0, done))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  const post = async (path: string, body?: object, type = "application/json", member = true) =>
    fetch(url + path, {
      method: body ? "POST" : "GET",
      headers: { ...(member && { Cookie: "member" }), ...(body && { "Content-Type": type }) },
      body: body && JSON.stringify(body),
    })
  return { post, url }
}

/** The gifts of the development server, on the profile of the member. */
async function start(roy: RoyConfig | null = devBank) {
  const store = await testing.open()

  const money = bank()
  const profile = createProfileApi(store, userOf, true, {
    now: () => AT,
    currency: "roy",
  })
  const gifts = createDevProgressionApi(store, userOf, true, roy, profile, {
    fetch: money.send,
    now: () => AT,
  })
  const { post } = await listen((request, response) => profile.handle(request, response) || gifts.handle(request, response))

  const read = async (): Promise<Profile> => (await post("/api/profile")).json() as Promise<Profile>
  return { store, money, post, read }
}

describe.skipIf(!TEST_DATABASE_URL)("the gifts of the development server", () => {
  it("adds XP to the ledger since the last prestige, and never under zero", async () => {
    const game = await start()

    const given = await game.post("/api/dev/xp", { xp: 600 })

    expect(await given.json()).toMatchObject({
      standing: { level: 1, prestige: 0, into: 100, needed: 700 },
      xpToday: { earned: 0 },
    })
    expect(await (await game.post("/api/dev/xp", { xp: -5_000 })).json()).toMatchObject({
      standing: { level: 0, into: 0 },
      xpToday: { earned: 0 },
    })
    expect((await game.store.progress(MEMBER))!.xp).toBe(0)

    for (const body of [
      { xp: 1_000_001 },
      { xp: -1_000_001 },
      { xp: 1.5 },
      { xp: "500" },
      {},
    ]) {
      expect((await game.post("/api/dev/xp", body)).status, JSON.stringify(body)).toBe(400)
    }

    expect((await game.post("/api/dev/xp", { xp: 1 }, "text/plain")).status).toBe(415)
    expect((await game.post("/api/dev/xp", { xp: 1 }, "application/json", false)).status).toBe(401)
    expect((await game.post("/api/dev/xp")).status).toBe(405)
    expect((await game.store.progress(MEMBER))!.xp).toBe(0)
    await game.store.close()
  })

  it("sets a level inside a prestige, and the unlocks follow", async () => {
    const game = await start()

    const given = (await game.post("/api/dev/level", { level: 12, prestige: 2 })).json() as Promise<Profile>
    const profile = await given

    expect(profile.standing).toEqual({ level: 12, prestige: 2, into: 0, needed: 2900, ready: false })
    expect(profile.unlocks.weapons).toContain("battle-axe")
    expect(profile.unlocks.weapons).not.toContain("sniper")
    expect(profile.unlocks.tunes).toContain("reload")
    expect(profile.roy.cap).toBe(royCap(12, 2))
    expect((await game.read()).standing).toEqual(profile.standing)

    // The last level is the resting one: ready, and the next prestige is the player's choice.
    expect(await (await game.post("/api/dev/level", { level: 50 })).json()).toMatchObject({
      standing: { level: 50, prestige: 0, ready: true },
    })

    for (const body of [
      { level: 51 },
      { level: -1 },
      { level: 3, prestige: 6 },
      { level: 2.5 },
    ]) {
      expect((await game.post("/api/dev/level", body)).status, JSON.stringify(body)).toBe(400)
    }

    await game.store.close()
  })

  it("gives ROY from the development bank, counted in the cap of the level", async () => {
    const game = await start()

    // A gift follows the cap of the level, as any gain: level 0 holds 200 a day.
    expect(await (await game.post("/api/dev/roy", { amount: 500 })).json()).toEqual({ error: "over-cap", cap: 200, earned: 0 })
    expect(game.money.state.payouts).toEqual([])

    // Level 16: a cap of 700.
    await game.post("/api/dev/level", { level: 16 })
    expect(royCap(16, 0)).toBe(700)
    const given = await game.post("/api/dev/roy", { amount: 500 })

    expect(await given.json()).toEqual({ amount: 500, balance: 600, cap: 700, earned: 500 })
    expect(game.money.state.payouts).toEqual([{ transactionID: expect.any(String), discordID: "1", amount: 500, reason: "Pixel Siege : développement" }])
    expect(await game.store.royEarned(DAY, "1")).toBe(500)
    expect((await game.read()).roy.earnedToday).toBe(500)

    // What would cross the cap is refused whole; what fits is given.
    expect(await (await game.post("/api/dev/roy", { amount: 300 })).json()).toEqual({ error: "over-cap", cap: 700, earned: 500 })
    expect(await (await game.post("/api/dev/roy", { amount: 200 })).json()).toEqual({ amount: 200, balance: 800, cap: 700, earned: 700 })
    expect((await game.read()).roy.earnedToday).toBe(700)
    expect((await game.post("/api/dev/roy", { amount: 100_001 })).status).toBe(400)
    expect((await game.post("/api/dev/roy", { amount: -1 })).status).toBe(400)
    expect(game.money.state.payouts).toHaveLength(2)
    await game.store.close()
  })

  it("gives nothing from the real bank, nor without ROY, nor to a stranger", async () => {
    const real = await start({ ...devBank, url: REAL })

    expect(await (await real.post("/api/dev/roy", { amount: 500 })).json()).toEqual({ error: "not-dev" })
    expect(real.money.state.payouts).toEqual([])
    expect(await real.store.royEarned(DAY, "1")).toBe(0)
    await real.store.close()

    const bare = await start(null)
    expect((await bare.post("/api/dev/roy", { amount: 500 })).status).toBe(503)
    // XP and levels need no bank.
    expect((await bare.post("/api/dev/level", { level: 7 })).status).toBe(200)
    await bare.store.close()

    expect((await bare.post("/api/dev/roy", { amount: 500 }, "application/json", false)).status).toBe(401)
  })
})

describe("the gifts are never mounted by the production server", () => {
  it("answers 404 to them on a server built as `main.ts` builds its own", async () => {
    const store = await testing.open()

    const money = bank()
    const auth = createDiscordAuth(null, "key", { fetch: money.send })
    const roy = devBank
    const till = createShopTill(store, money.send)
    const profile = createProfileApi(store, auth.userOf, false, { currency: "roy" })
    const handlers = [
      createUpdateNotice(undefined, () => AT).handle,
      (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse) => auth.handle(request, response),
      createRoyApi(roy, auth.userOf, store, { fetch: money.send }),
      createStatsApi(store, auth.userOf, false),
      createTelemetryApi(store, auth.userOf, false),
      createSkinsApi(store, auth.userOf, false, roy, { fetch: money.send }).handle,
      createWardrobeApi(store, auth.userOf, false, roy, { fetch: money.send }).handle,
      profile.handle,
      createCratesApi(store, auth.userOf, false, roy, { fetch: money.send, till }).handle,
      createTunesApi(store, auth.userOf, false, roy, profile, { till }).handle,
      createBoostsApi(store, auth.userOf, false, roy, {
        now: () => AT,
        till,
      }).handle,
    ]
    const { post } = await listen((request, response) => handlers.some((handle) => handle(request, response)))

    for (const path of ["/api/dev/xp", "/api/dev/level", "/api/dev/roy"]) {
      expect((await post(path, { xp: 100, level: 3, amount: 100 })).status, path).toBe(404)
    }

    expect(money.state.payouts).toEqual([])
    expect(await store.progress(MEMBER)).toBeNull()
    await store.close()
  })

  it("is wired in the dev API alone", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8")
    const dev = readFileSync(new URL("./dev-api.ts", import.meta.url), "utf8")

    expect(main).not.toContain("dev-progression")
    expect(main).not.toContain("/api/dev/")
    expect(dev).toContain("createDevProgressionApi(games")
    expect(dev).toContain("gifts.handle(request, response)")
  })
})
