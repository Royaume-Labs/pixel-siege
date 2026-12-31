import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { cumulativeXp } from "@/game/data/progression"
import { tunePrice } from "@/game/data/pricing"
import { createBank, type RoyConfig } from "./bank.ts"
import { createProfileApi, type Class, type Profile } from "./profile-api.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"
import { createTunesApi, homeTunePrice } from "./tunes-api.ts"

const testing = testStore("tunes-api")
const servers: Server[] = []
const MEMBER = "discord:1"
const config: RoyConfig = { apiKey: "k", url: "", dailyReward: 0, bankShare: 0 }

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A bank that applies each transaction once, like the ROY API. */
const bank = (balance: number) => {
  const applied = new Set<string>()
  const state = { balance, lost: false, payments: 0, refused: false, reasons: [] as string[] }
  const send = (async (url: string, init: RequestInit) => {
    if (!init.body) return Response.json({ balance: state.balance })

    const { transactionID, amount, reason } = JSON.parse(String(init.body))
    state.payments++
    state.reasons.push(reason)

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

/** The workbench on the profile, paying through the bank of the shop. */
const start = async ({
  roy = config,
  send = bank(45_000).send,
  level = 6,
}: {
  roy?: RoyConfig | null
  send?: typeof fetch
  level?: number
} = {}) => {
  const store = await testing.open()
  const userOf = (request: { headers: { cookie?: string } }) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null)
  const queue = createQueue()
  const profile = createProfileApi(store, userOf, true, { queue, currency: "roy" })
  const tunes = createTunesApi(store, userOf, true, createBank(store, roy, { fetch: send }), { profile, queue })
  const server = createServer((request, response) => {
    if (profile.handle(request, response) || tunes.handle(request, response)) return
    response.writeHead(404).end()
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  const call = async (path: string, method = "GET", body?: object, type = "application/json", member = true) =>
    fetch(url + path, {
      method,
      headers: { ...(member && { Cookie: "member" }), ...(body && { "Content-Type": type }) },
      body: body && JSON.stringify(body),
    })
  const post = (path: string, body: object, type?: string, member = true) => call(path, "POST", body, type, member)

  // The profile is converted empty, then the player stands where the test needs.
  await call("/api/profile")
  await store.saveProgress(MEMBER, { ...(await store.progress(MEMBER))!, xp: cumulativeXp(level) })

  const read = async (): Promise<Profile> => (await call("/api/profile")).json()
  const classOf = (profile: Profile, slot = 1) => profile.classes[slot - 1] as Class | null
  const buy = (slot: number, weapon: "main" | "side", stat: string) => post("/api/shop/tunes", { slot, weapon, stat })
  /** The kit adopted as the first class: a legendary sniper and a pistol. */
  const adopt = async (main: { id: string; rarity: number }) =>
    post("/api/profile/adopt-class", {
      main,
      side: { id: "pistol", rarity: 0 },
      tunes: {},
    })
  return { store, call, post, buy, read, classOf, adopt }
}

describe.skipIf(!TEST_DATABASE_URL)("the workbench of the locker", () => {
  it("charges the price of the first wave, once, and writes the level once", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    // A common submachine gun: 160 at the first wave, three quarters for damage.
    expect(homeTunePrice("damage", { id: "smg", rarity: 0 })).toBe(tunePrice("damage", { id: "smg", rarity: 0 }, 1))
    expect(homeTunePrice("damage", { id: "smg", rarity: 0 })).toBe(120)

    const bought = await shop.buy(1, "main", "damage")

    expect(await bought.json()).toEqual({
      result: "paid",
      balance: 45_000 - 120,
      class: expect.objectContaining({
        slot: 1,
        main: {
          id: "smg",
          rarity: 0,
          tunes: { damage: 1 },
          attachments: {},
        },
      }),
    })
    expect(roy.state.payments).toBe(1)
    expect(roy.state.reasons).toEqual(["Pixel Siege : réglage (casier)"])
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({ damage: 1 })
    expect(await shop.store.pendingOrder(MEMBER)).toBeNull()

    // A common weapon holds one level: the next one is refused, and nothing is paid.
    expect(await (await shop.buy(1, "main", "damage")).json()).toEqual({ error: "maxed" })
    expect(roy.state.payments).toBe(1)
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({ damage: 1 })
    await shop.store.close()
  })

  it("charges a legendary weapon what the station charges it at the first wave", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    // A legendary sniper: 200 × 1.4 × 4, rounded, three quarters for damage.
    expect(homeTunePrice("damage", { id: "sniper", rarity: 4 })).toBe(tunePrice("damage", { id: "sniper", rarity: 4 }, 1))
    expect(homeTunePrice("damage", { id: "sniper", rarity: 4 })).toBe(840)
    expect((await shop.adopt({ id: "sniper", rarity: 4 })).status).toBe(200)

    const first = await shop.buy(1, "main", "damage")
    const second = await shop.buy(1, "main", "damage")

    expect(await first.json()).toMatchObject({
      result: "paid",
      balance: 45_000 - 840,
      class: {
        main: {
          tunes: { damage: 1 },
        },
      },
    })
    // A legendary weapon holds four levels: the second one is sold.
    expect(await second.json()).toMatchObject({
      result: "paid",
      balance: 45_000 - 2 * 840,
      class: {
        main: {
          tunes: { damage: 2 },
        },
      },
    })
    expect(roy.state.payments).toBe(2)
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({ damage: 2 })
    await shop.store.close()
  })

  it("refuses what is locked: a slot shut or empty, a stat not open, a stat the weapon cannot take", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    expect(await (await shop.buy(2, "main", "damage")).json()).toEqual({ error: "locked" })
    expect(await (await shop.buy(3, "main", "damage")).json()).toEqual({ error: "locked" })
    // Accuracy opens at level 7.
    expect(await (await shop.buy(1, "main", "accuracy")).json()).toEqual({ error: "locked" })
    // A firearm has no critical blow to improve.
    expect(await (await shop.buy(1, "main", "crit")).json()).toEqual({ error: "locked" })
    expect(roy.state.payments).toBe(0)
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({})
    await shop.store.close()

    const novice = await start({ level: 0 })
    // Nothing is open at level 0, not even damage.
    expect(await (await novice.buy(1, "main", "damage")).json()).toEqual({ error: "locked" })
    await novice.store.close()
  })

  it("writes nothing when the bank refuses, nor without ROY, nor on a bad body", async () => {
    const poor = await start({ send: bank(10).send })

    expect((await poor.buy(1, "main", "damage")).status).toBe(402)
    expect((await poor.store.classes(MEMBER))[0]!.main.tunes).toEqual({})
    expect(await poor.store.pendingOrder(MEMBER)).toBeNull()
    expect((await poor.post("/api/shop/tunes", { slot: 1, weapon: "main", stat: "damage" }, "text/plain")).status).toBe(415)
    expect((await poor.call("/api/shop/tunes", "POST", { slot: 1, weapon: "main", stat: "damage" }, "application/json", false)).status).toBe(401)

    const elsewhere = bank(45_000)
    elsewhere.state.refused = true
    const unknown = await start({ send: elsewhere.send })
    expect(await (await unknown.buy(1, "main", "damage")).json()).toEqual({ error: "unknown-player" })
    expect((await unknown.store.classes(MEMBER))[0]!.main.tunes).toEqual({})

    const bare = await start({ roy: null })
    expect((await bare.buy(1, "main", "damage")).status).toBe(503)

    const broken = await start()
    for (const body of [
      {},
      { slot: 1, weapon: "main" },
      { slot: 1, weapon: "main", stat: "nope" },
      { slot: 4, weapon: "main", stat: "damage" },
      { slot: 1, weapon: "both", stat: "damage" },
    ]) {
      expect((await broken.post("/api/shop/tunes", body)).status, JSON.stringify(body)).toBe(400)
    }
    expect((await broken.call("/api/shop/tunes")).status).toBe(405)
    for (const shop of [poor, unknown, bare, broken]) await shop.store.close()
  })

  it("charges once and writes once when the answer of the bank is lost", async () => {
    const roy = bank(5000)
    const shop = await start({ send: roy.send })
    roy.state.lost = true

    expect((await shop.buy(1, "main", "damage")).status).toBe(502)
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({})
    expect(await shop.store.pendingOrder(MEMBER)).toMatchObject({ key: "tune:1:main:damage:0" })

    roy.state.lost = false
    const retried = await shop.buy(1, "main", "damage")

    expect(await retried.json()).toMatchObject({
      result: "paid",
      class: {
        main: {
          tunes: { damage: 1 },
        },
      },
    })
    expect(roy.state.balance).toBe(5000 - 120)
    expect((await shop.store.classes(MEMBER))[0]!.main.tunes).toEqual({ damage: 1 })
    await shop.store.close()
  })
})
