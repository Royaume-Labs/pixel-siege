import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { BOOSTS, type BoostId } from "@/game/data/boosts"
import { CRATES, crateContents, type CrateDrop } from "@/game/data/crates"
import { createBank, type RoyConfig } from "./bank.ts"
import { createBoostsApi } from "./boosts-api.ts"
import { createCratesApi } from "./crates-api.ts"
import { createProfileApi } from "./profile-api.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("crates-api")
const servers: Server[] = []
const MEMBER = "discord:1"
const config: RoyConfig = { apiKey: "k", url: "", dailyReward: 0, bankShare: 0 }

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A bank that applies each transaction once, like the ROY API. */
const bank = (balance: number) => {
  const applied = new Set<string>()
  const state = { balance, lost: false, payments: 0, refused: false }
  const send = (async (url: string, init: RequestInit) => {
    if (!init.body) return Response.json({ balance: state.balance })

    const { transactionID, amount } = JSON.parse(String(init.body))
    state.payments++

    if (state.refused) return Response.json({}, { status: 404 })

    if (!applied.has(transactionID)) {
      if (amount > state.balance) return Response.json({}, { status: 422 })

      applied.add(transactionID)
      state.balance -= amount
    }

    if (state.lost) throw new Error("Answer lost")

    return Response.json({ balance: state.balance })
  }) as unknown as typeof fetch
  return { state, send }
}

/** The shop and the profile on one server, paying through one till. */
const start = async ({
  roy = config,
  send = bank(45_000).send,
  at = Date.UTC(2026, 11, 28, 12),
  roll,
}: {
  roy?: RoyConfig | null
  send?: typeof fetch
  at?: number
  /** A draw forced for every roll of a crate. */
  roll?: () => number
} = {}) => {
  const store = await testing.open()

  const clock = { at }
  const userOf = (request: { headers: { cookie?: string } }) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null)
  const queue = createQueue()
  const bank = createBank(store, roy, { fetch: send })
  const crates = createCratesApi(store, userOf, true, bank, { roll })
  const boosts = createBoostsApi(store, userOf, true, bank, {
    queue,
    now: () => clock.at,
  })
  const profile = createProfileApi(store, userOf, true, {
    queue,
    now: () => clock.at,
    currency: "roy",
  })
  const server = createServer((request, response) => {
    if (crates.handle(request, response) || boosts.handle(request, response) || profile.handle(request, response)) return

    response.writeHead(404).end()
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
  const buy = (crate: string) => post("/api/shop/crates", { crate })
  /** Everything a crate can hold, written down as the player's. */
  const ownEverything = async (crate: "royal") => {
    for (const { kind, items } of crateContents(crate)) {
      for (const { id, weapon } of items) {
        if (kind === "skin") await store.saveSkin(MEMBER, "roy", { weapon: weapon ?? "*", skin: id, price: 0, transaction: "tx", owned: true })
        else if (kind === "piece") await store.saveWardrobePiece(MEMBER, "roy", { piece: id, price: 0, transaction: "tx", owned: true })
        else await store.saveFinish(MEMBER, "roy", { finish: id, price: 0, transaction: "tx", owned: true })
      }
    }
  }
  /** Whether the player holds what a drop says. */
  const holds = async (drop: CrateDrop) =>
    drop.kind === "skin"
      ? (await store.skins(MEMBER, "roy")).some((row) => row.owned && row.skin === drop.id && row.weapon === (drop.weapon ?? "*"))
      : drop.kind === "piece"
        ? (await store.wardrobe(MEMBER, "roy")).some((row) => row.owned && row.piece === drop.id)
        : drop.kind === "finish"
          ? (await store.finishes(MEMBER, "roy")).some((row) => row.owned && row.finish === drop.id)
          : (await store.boosts(MEMBER)).some(({ id }) => id === drop.id)
  return { store, clock, call, post, buy, ownEverything, holds }
}

describe.skipIf(!TEST_DATABASE_URL)("the crates", () => {
  it("is paid once at the price of the server, then drawn by it and written as owned", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    const opened = await shop.buy("kingdom")

    expect(opened.status).toBe(200)
    const { drops, balance } = (await opened.json()) as {
      drops: CrateDrop[]
      balance: number
    }

    // What came out is what `openCrate` gave: one, two or three drops.
    expect(drops.length).toBeGreaterThanOrEqual(1)
    expect(balance).toBe(45_000 - 750)
    expect(roy.state.payments).toBe(1)

    for (const drop of drops) {
      // What came out is of the catalogue, and the player holds it.
      expect(
        crateContents("kingdom").some((row) => row.rarity === drop.rarity && row.items.some((item) => item.id === drop.id && item.weapon === drop.weapon)) ||
          drop.kind === "boost",
      ).toBe(true)
      expect(await shop.holds(drop)).toBe(true)
    }

    expect(await shop.store.pendingOrder(MEMBER)).toBeNull()
    await shop.store.close()
  })

  it("makes a duplicate a boost of the crate", { timeout: 60_000 }, async () => {
    const shop = await start({ send: bank(45_000).send })
    await shop.ownEverything("royal")

    const { drops, balance } = (await (await shop.buy("royal")).json()) as {
      drops: CrateDrop[]
      balance: number
    }

    expect(balance).toBe(45_000 - 4000)

    // One to three items: each one the player holds already, so each one a boost.
    expect(drops.length).toBeGreaterThanOrEqual(1)
    expect(drops.length).toBeLessThanOrEqual(3)
    expect([...new Set(drops.map(({ kind, id }) => `${kind}:${id}`))]).toEqual(["boost:xp-180"])
    expect(await shop.store.boosts(MEMBER)).toEqual([{ id: "xp-180", count: drops.length }])
    await shop.store.close()
  })

  it("gives one skin and two boosts when the same skin is drawn three times", async () => {
    // The lowest roll at every draw: the commonest skin of the crate, and each bonus drop.
    const shop = await start({
      roll: () => 0,
    })

    const { drops } = (await (await shop.buy("kingdom")).json()) as { drops: CrateDrop[] }
    const skins = drops.filter(({ kind }) => kind === "skin")

    expect(drops.map(({ kind }) => kind).sort()).toEqual(["boost", "boost", "skin"])
    expect(new Set(skins.map(({ id }) => id)).size).toBe(1)
    expect(drops.filter(({ kind }) => kind === "boost").map(({ id }) => id)).toEqual(["xp-30", "xp-30"])
    expect((await shop.store.skins(MEMBER, "roy")).filter((row) => row.owned)).toHaveLength(1)
    expect(await shop.store.boosts(MEMBER)).toEqual([{ id: "xp-30", count: 2 }])
    await shop.store.close()
  })

  it("draws nothing when the bank refuses", { timeout: 30_000 }, async () => {
    const poor = await start({ send: bank(10).send })

    expect((await poor.buy("kingdom")).status).toBe(402)
    expect(await poor.store.skins(MEMBER, "roy")).toEqual([])
    expect(await poor.store.boosts(MEMBER)).toEqual([])
    expect(await poor.store.pendingOrder(MEMBER)).toBeNull()

    const unknown = bank(45_000)
    unknown.state.refused = true
    const elsewhere = await start({ send: unknown.send })
    expect((await elsewhere.buy("kingdom")).status).toBe(404)
    expect(await elsewhere.store.skins(MEMBER, "roy")).toEqual([])
    await poor.store.close()
    await elsewhere.store.close()
  })

  it("charges ROY once when the answer of the bank is lost, and draws then", async () => {
    const roy = bank(5000)
    const shop = await start({ send: roy.send })
    roy.state.lost = true

    expect((await shop.buy("kingdom")).status).toBe(502)
    expect(await shop.store.skins(MEMBER, "roy")).toEqual([])
    expect(await shop.store.boosts(MEMBER)).toEqual([])
    expect(await shop.store.pendingOrder(MEMBER)).toMatchObject({ key: "crate:kingdom" })

    roy.state.lost = false
    const opened = await shop.buy("kingdom")

    expect(opened.status).toBe(200)
    // A transaction sent again is applied once: the price left one time.
    expect(roy.state.balance).toBe(5000 - 750)
    expect(((await opened.json()) as { drops: CrateDrop[] }).drops.length).toBeGreaterThan(0)
    await shop.store.close()
  })

  it("refuses what does not exist, a stranger, a form and a missing ROY", async () => {
    const shop = await start()

    expect(await (await shop.buy("nope")).json()).toEqual({ error: "unknown-crate" })
    expect((await shop.post("/api/shop/crates", { crate: "kingdom" }, "text/plain")).status).toBe(415)
    expect((await shop.post("/api/shop/crates", { crate: "kingdom" }, "application/json", false)).status).toBe(401)
    expect(CRATES.map(({ id }) => id)).toContain("royal")

    const bare = await start({ roy: null, send: bank(45_000).send })
    expect((await bare.buy("kingdom")).status).toBe(503)
    await shop.store.close()
    await bare.store.close()
  })

  it("wears a finish the player owns, or none", async () => {
    const shop = await start()

    await shop.store.saveFinish(MEMBER, "roy", { finish: "ember", price: 0, transaction: "tx", owned: true })
    await shop.store.saveFinish(MEMBER, "roy", { finish: "gold", price: 0, transaction: "tx", owned: false })
    expect((await shop.post("/api/profile/finish", { finish: "gold" })).status).toBe(403)
    expect((await shop.post("/api/profile/finish", { finish: 3 })).status).toBe(403)

    expect((await shop.post("/api/profile/finish", { finish: "ember" })).status).toBe(204)
    expect(await (await shop.call("/api/profile")).json()).toMatchObject({
      finishes: {
        owned: ["ember"],
        worn: "ember",
      },
    })
    expect((await shop.post("/api/profile/finish", { finish: null })).status).toBe(204)
    expect(await shop.store.wornFinish(MEMBER)).toBeNull()
    await shop.store.close()
  })
})

describe.skipIf(!TEST_DATABASE_URL)("the boosts", () => {
  const stockOf = (
    stock: readonly {
      id: BoostId
      count: number
    }[],
    id: BoostId,
  ) => stock.find((held) => held.id === id)?.count ?? 0

  it("says what is held, what runs and what each costs", async () => {
    const shop = await start()

    expect(await (await shop.call("/api/shop/boosts")).json()).toEqual({
      stock: [],
      running: null,
      prices: { "xp-30": BOOSTS["xp-30"].price, "xp-60": BOOSTS["xp-60"].price, "xp-180": BOOSTS["xp-180"].price },
    })
    expect((await shop.call("/api/shop/boosts", "GET", undefined, "application/json", false)).status).toBe(401)
    await shop.store.close()
  })

  it("sells a boost for its price, then starts one of the stock, one at a time", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    const bought = await shop.post("/api/shop/boosts", { boost: "xp-30" })

    expect(await bought.json()).toEqual({
      result: "paid",
      balance: 45_000 - 200,
      stock: [{ id: "xp-30", count: 1 }],
    })
    expect(await (await shop.call("/api/shop/boosts")).json()).toMatchObject({
      stock: [{ id: "xp-30", count: 1 }],
      running: null,
    })

    // Nothing to start yet.
    expect(await (await shop.post("/api/boosts/start", { boost: "xp-60" })).json()).toEqual({ error: "empty" })
    const started = await shop.post("/api/boosts/start", { boost: "xp-30" })

    expect(await started.json()).toMatchObject({
      running: { id: "xp-30", endsAt: Date.UTC(2026, 11, 28, 12, 30) },
      stock: [],
    })
    expect(await (await shop.call("/api/shop/boosts")).json()).toMatchObject({
      running: { id: "xp-30", endsAt: Date.UTC(2026, 11, 28, 12, 30) },
    })

    // One runs: another is refused, and the one refused is still in the stock.
    await shop.post("/api/shop/boosts", { boost: "xp-60" })
    expect(await (await shop.post("/api/boosts/start", { boost: "xp-60" })).json()).toEqual({ error: "running" })
    expect(stockOf(await shop.store.boosts(MEMBER), "xp-60")).toBe(1)

    // Past its end, the next one goes.
    shop.clock.at = Date.UTC(2026, 11, 28, 12, 31)
    expect(await (await shop.post("/api/boosts/start", { boost: "xp-60" })).json()).toMatchObject({
      running: { id: "xp-60" },
      stock: [],
    })
    expect(roy.state.balance).toBe(45_000 - 200 - 350)
    await shop.store.close()
  })

  it("buys nothing without ROY, nor past the balance, nor what does not exist", async () => {
    const poor = await start({ send: bank(10).send })

    expect((await poor.post("/api/shop/boosts", { boost: "xp-180" })).status).toBe(402)
    expect(await poor.store.boosts(MEMBER)).toEqual([])
    expect(await (await poor.post("/api/shop/boosts", { boost: "nope" })).status).toBe(400)
    expect((await poor.post("/api/boosts/start", { boost: "nope" })).status).toBe(400)
    expect((await poor.post("/api/shop/boosts", { boost: "xp-30" }, "text/plain")).status).toBe(415)

    const bare = await start({ roy: null })
    expect((await bare.post("/api/shop/boosts", { boost: "xp-30" })).status).toBe(503)
    // Starting needs no ROY: what is held is held.
    await bare.store.addBoost(MEMBER, "xp-30", 1)
    expect((await bare.post("/api/boosts/start", { boost: "xp-30" })).status).toBe(200)
    await poor.store.close()
    await bare.store.close()
  })

  it("doubles the XP of a wave while the boost started here runs", async () => {
    const shop = await start()

    const { store } = shop

    await shop.call("/api/profile")
    await store.recordRun(MEMBER, "solo", 30, false)
    await store.addBoost(MEMBER, "xp-30", 1)
    await shop.post("/api/boosts/start", { boost: "xp-30" })

    expect(await (await shop.post("/api/profile/xp", { wave: 30, kills: 10, replayed: false, difficulty: "normal" })).json()).toMatchObject({ gained: 620 })
    await store.close()
  })
})
