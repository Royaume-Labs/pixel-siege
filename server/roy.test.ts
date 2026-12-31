import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { cumulativeXp, royCap, royShare } from "@/game/data/progression"
import { createBank, royConfig } from "./bank.ts"
import type { GameStore } from "./game-store.ts"
import { createRoyApi, lootShare } from "./roy.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("roy")

/** A fake ROY API: the real one is never called by tests. */
const royApi = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const config = royConfig({ ROY_API_KEY: "roy_test" }, true)

const DAY = 24 * 60 * 60 * 1000
let clock = DAY
/** One closing per store, whatever goes through `build`. */
const stops = new Map<GameStore, () => Promise<void>>()

const SECRET = "server-key"

/** Each test gets a server of its own: nothing of a run survives it. The member stands at level 50 by default: full share, the greatest cap of a first prestige. */
const build = (
  store: GameStore,
  roll: () => number = Math.random,
  id = "42",
  standing: {
    level: number
    prestige: number
  } | null = { level: 50, prestige: 0 },
) => {
  if (!stops.has(store)) stops.set(store, () => store.close())
  // Queued before any call the server makes: the first reward reads it.
  if (standing) {
    void store.saveProgress(`discord:${id}`, {
      xp: cumulativeXp(standing.level),
      prestiges: standing.prestige,
      xpTodayDay: "",
      xpToday: 0,
      converted: true,
      classSlot: 1,
      reached: 0,
    })
  }

  return createRoyApi(createBank(store, config, { fetch: royApi as unknown as typeof fetch }), () => ({ id, name: "Gaël", avatarUrl: "" }), store, {
    queue: createQueue(),
    now: () => clock,
    random: roll,
    secret: SECRET,
  })
}

let handle: ReturnType<typeof build>
let server: Server
let url: string

afterAll(() => {
  server.close()
})

afterEach(async () => {
  for (const close of stops.values()) await close()

  stops.clear()
})

const buy = (order: object, type = "application/json") =>
  fetch(`${url}/api/roy/purchases`, {
    method: "POST",
    headers: { "Content-Type": type },
    body: JSON.stringify(order),
  })

const sent = (call: number) => JSON.parse(String(royApi.mock.calls[call][1].body))

describe("the settings of ROY", () => {
  it("needs a key, sign-in and clean settings", () => {
    expect(royConfig({}, true)).toBeNull()
    expect(() => royConfig({ ROY_API_KEY: "k" }, false)).toThrow()
    expect(() => royConfig({ ROY_API_KEY: "k", ROY_DAILY_REWARD: "abc" }, true)).toThrow()
    expect(() => royConfig({ ROY_API_KEY: "k", ROY_BANK_SHARE: "0" }, true)).toThrow()
    expect(() => royConfig({ ROY_API_KEY: "k", ROY_API_BASE_URL: "http://roy.example" }, true)).toThrow()
    expect(royConfig({ ROY_API_KEY: "k", ROY_API_BASE_URL: "http://localhost:9" }, true)).not.toBeNull()
  })

  it("addresses the bank the key belongs to", () => {
    expect(royConfig({ ROY_API_KEY: "k" }, true)?.url).toBe("https://roy.leroyaume.fun")
    expect(royConfig({ ROY_API_KEY: "k", ROY_API_BASE_URL: "dev-roy" }, true)?.url).toBe("https://dev-roy.leroyaume.fun")
    expect(royConfig({ ROY_API_KEY: "k", ROY_API_BASE_URL: "https://dev-roy.leroyaume.fun/" }, true)?.url).toBe("https://dev-roy.leroyaume.fun")
  })
})

describe.skipIf(!TEST_DATABASE_URL)("ROY", () => {
  beforeAll(async () => {
    handle = build(await testing.open())
    server = createServer((request, response) => {
      if (!handle(request, response)) response.end("other")
    })
    await new Promise<void>((resolve) => server.listen(0, resolve))
    url = `http://localhost:${(server.address() as AddressInfo).port}`
  })

  beforeEach(async () => {
    royApi.mockReset()
    clock += DAY
    handle = build(await testing.open())
  })

  it("reads the balance of the member", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 900 }))
    const wallet = await fetch(`${url}/api/roy/wallet`)
    expect(await wallet.json()).toEqual({ enabled: true, balance: 900 })
    expect(royApi.mock.calls[0][0]).toBe("https://roy.leroyaume.fun/players/42")
  })

  const rifle = { id: "rifle", rarity: 0 }
  const order = (wave = 9, weapon = rifle) => ({ item: "armory", wave, weapon })
  const applied = () => Response.json({ status: "applied", balance: 550 }, { status: 200 })

  it("debits the member at its own price, not the one asked", async () => {
    royApi.mockResolvedValueOnce(applied())
    const response = await buy({ ...order(500), amount: 1 })
    expect(await response.json()).toMatchObject({ result: "paid", balance: 550 })
    expect(sent(0)).toMatchObject({ discordID: "42", amount: 200 })
  })

  it("charges once for two purchases sent at once", async () => {
    // A bank that takes its time, as a real one does: the second purchase comes before the first is answered.
    royApi.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30))
      return applied()
    })
    const answers = await Promise.all([
      buy(order()),
      buy(order()),
    ])

    // The second purchase finds the order the first wrote, and sends its transaction.
    expect(answers.map(({ status }) => status)).toEqual([200, 200])
    expect(sent(1).transactionID).toBe(sent(0).transactionID)
  })

  it("answers the next purchase of a member whose last one failed", { timeout: 60_000 }, async () => {
    // A bank that says nothing twice: the purchase is lost, the next one must not be.
    royApi.mockRejectedValue(new Error("cut"))
    expect((await buy(order())).status).toBe(502)
    royApi.mockResolvedValueOnce(applied())
    expect(await (await buy(order(8))).json()).toMatchObject({ result: "paid", balance: 550 })
  })

  it("retries with the same transaction, applied once", async () => {
    royApi
      .mockRejectedValueOnce(new Error("cut"))
      .mockResolvedValueOnce(Response.json({ status: "duplicate" }))
      .mockResolvedValueOnce(Response.json({ balance: 10 }))
    const response = await buy(order())
    expect(await response.json()).toMatchObject({ result: "paid", balance: 10 })
    expect(sent(1).transactionID).toBe(sent(0).transactionID)
  })

  it("retries a purchase that lost its answer with the same transaction", async () => {
    royApi.mockRejectedValue(new Error("cut"))
    await buy(order())
    royApi.mockResolvedValueOnce(Response.json({ status: "duplicate", balance: 550 }))
    const response = await buy(order())
    expect(await response.json()).toMatchObject({ result: "paid", balance: 550 })
    expect(sent(2).transactionID).toBe(sent(1).transactionID)
  })

  it("names the second chance and the tunes at the bank", async () => {
    royApi.mockResolvedValue(applied())
    await buy({ item: "second-chance", wave: 1 })
    await buy({ item: "tune-crit", wave: 1, weapon: rifle })
    await buy({ item: "tune-pierce", wave: 1, weapon: rifle })
    expect(sent(0).reason).toBe("Pixel Siege : seconde chance (vague 1)")
    expect(sent(1).reason).toBe("Pixel Siege : amélioration des coups critiques (vague 1)")
    expect(sent(2).reason).toBe("Pixel Siege : amélioration perçante (vague 1)")
  })

  it.each([
    [422, "insufficient"],
    [404, "unknown-player"],
  ])("reports a %i as %s", async (status, result) => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 5 }, { status }))
    const response = await buy(order())
    expect(await response.json()).toMatchObject({ result })
  })

  const win = (wave: number, kills?: Record<string, number>) =>
    fetch(`${url}/api/roy/rewards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wave, kills, amount: 9999 }),
    }).then((response) => response.json())

  it("pays a cleared wave out of the bank, at its own amount", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(1)).toEqual({ amount: 100, balance: 700 })
    expect(royApi.mock.calls[1][0]).toBe("https://roy.leroyaume.fun/bank/payouts")
    expect(sent(1)).toMatchObject({ discordID: "42", amount: 100 })
    // Too soon for another wave.
    expect(await win(2)).toEqual({ amount: 0, balance: null })
    expect(royApi).toHaveBeenCalledTimes(2)
  })

  it("pays the wave the server reached, not the one claimed", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(500)).toMatchObject({ amount: 100 })
    expect(sent(1)).toMatchObject({ amount: 100 })
  })

  it("pays the loot of the zombies of a new wave", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    handle = build(await testing.open(), () => 0)
    expect(await win(1, { "zombie-standard": 3 })).toEqual({ amount: 103, balance: 700 })
    expect(sent(1)).toMatchObject({ discordID: "42", amount: 103 })
  })

  it("pays the gilded body on a wave of the treasury", async () => {
    const store = await testing.open()

    handle = build(store, () => 0)
    await store.royTrackRun("42", 9, 9, clock - 61_000)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(10, { "zombie-gold": 1 })).toEqual({ amount: 609, balance: 700 })
    expect(sent(1)).toMatchObject({ discordID: "42", amount: 609 })
  })

  it.each([
    [0.099, 609],
    [0.1, 110],
    [0.75, 114],
    [0.99, 119],
  ])("drops the jackpot of the gilded body one time in ten, the common loot otherwise (roll %s)", async (roll, amount) => {
    const store = await testing.open()

    handle = build(store, () => roll)
    await store.royTrackRun("42", 9, 9, clock - 61_000)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(10, { "zombie-gold": 1 })).toEqual({ amount, balance: 700 })
  })

  it("pays no loot for a wave the run has already reached", async () => {
    const store = await testing.open()

    handle = build(store, () => 0)
    await store.royTrackRun("42", 10, 10, clock - 61_000)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    expect(await win(10, { "zombie-standard": 3 })).toEqual({ amount: 109, balance: 700 })
  })

  it("keeps the caps across a restart", async () => {
    const store = await testing.open()

    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    handle = build(store)
    expect(await win(1)).toMatchObject({ amount: 100 })
    // A restart: a fresh relay on the same store, on the same day.
    handle = build(store)
    const day = new Date(clock).toISOString().slice(0, 10)

    expect(await store.royEarned(day, "42")).toBe(100)
    expect(await store.royBudget(day)).toBe(1900)
    expect(await store.royRun("42")).toEqual({ tracked: 1, reached: 1, advancedAt: clock, rewardedAt: clock })
  })

  it("climbs one wave at a time", async () => {
    royApi
      .mockResolvedValueOnce(Response.json({ balance: 100_000 }))
      .mockResolvedValueOnce(Response.json({ balance: 700 }))
      .mockResolvedValueOnce(Response.json({ balance: 701 }))
    expect(await win(1)).toMatchObject({ amount: 100 })
    clock += 61_000
    expect(await win(2)).toMatchObject({ amount: 101 })
    expect(sent(1)).toMatchObject({ amount: 100 })
    expect(sent(2)).toMatchObject({ amount: 101 })
  })

  it("pays one wave at a time", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 700 }))
    const [first, second] = await Promise.all([
      win(1),
      win(1),
    ])
    expect(first.amount + second.amount).toBe(100)
    expect(royApi).toHaveBeenCalledTimes(2)
  })

  it("pays nothing out of an empty bank", async () => {
    royApi.mockResolvedValueOnce(Response.json({ balance: -100 }))
    expect(await win(1)).toEqual({ amount: 0, balance: null })
    expect(royApi).toHaveBeenCalledTimes(1)
  })

  it("pays a beginner in the share of the level, and stops at the cap of the level", { timeout: 60_000 }, async () => {
    const store = await testing.open()

    // Level 0: a cap of 200, a share of 2 %.
    handle = build(store, () => 0, "42", { level: 0, prestige: 0 })
    expect(royCap(0, 0)).toBe(200)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 100_000 }))
    expect(await win(1, { "zombie-standard": 3 })).toEqual({ amount: 2, balance: 100_000 })

    // The day is nearly full: one more wave fits, the next is refused by the cap of the level, far from 12 000.
    clock += 10 * DAY
    const day = new Date(clock).toISOString().slice(0, 10)
    await store.royEarn(day, "42", 198)
    royApi.mockImplementation(async () => Response.json({ balance: 100_000 }))
    clock += 61_000
    expect(await win(2)).toEqual({ amount: 2, balance: 100_000 })
    clock += 61_000
    expect(await win(3)).toEqual({ amount: 0, balance: null })
    expect(await store.royEarned(day, "42")).toBe(200)
  })

  it("keeps the bonus of the prestiges: 1 200 at level 0, 15 000 at level 50", async () => {
    const store = await testing.open()

    handle = build(store, () => 0, "42", { level: 0, prestige: 1 })
    expect(royCap(0, 1)).toBe(1200)
    expect(Math.round(100 * royShare(1200))).toBe(10)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 100_000 }))
    expect(await win(1)).toEqual({ amount: 10, balance: 100_000 })

    // Prestige 3: the greatest cap, a share of 125 %.
    handle = build(store, () => 0, "43", { level: 50, prestige: 3 })
    expect(royCap(50, 3)).toBe(15_000)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 100_000 }))
    expect(await win(1)).toEqual({ amount: 125, balance: 100_000 })
  })

  it("stands a player whose history was not converted yet from that history", async () => {
    const store = await testing.open()

    // Wave 30, 40 runs, 6 000 kills: 11 600 XP, level 8, a cap of 400.
    for (let run = 0; run < 40; run++) await store.recordRun("discord:42", "solo", 30, false)

    await store.recordKills("discord:42", "solo", "zombie-standard", 6000)
    handle = build(store, () => 0, "42", null)
    expect(royCap(8, 0)).toBe(400)
    royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 100_000 }))
    expect(await win(1)).toEqual({ amount: Math.round(100 * royShare(400)), balance: 100_000 })
  })

  it("pays a weapon back at what it cost, under the cap of the level", async () => {
    const store = await testing.open()

    handle = build(store, Math.random, "42", { level: 0, prestige: 0 })
    const { receipt } = await bought()

    // A weapon of 200 fits the cap of a beginner, at what it cost.
    bank()
    expect(await sellBack(receipt)).toMatchObject({ result: "paid" })
    expect(sent(1)).toMatchObject({ amount: 200 })
    expect(await sellBack(receipt)).toMatchObject({ result: "unavailable" })
  })

  it("slows a member down", async () => {
    royApi.mockResolvedValue(Response.json({ balance: 1 }))
    const answers = await Promise.all(Array.from({ length: 11 }, () => fetch(`${url}/api/roy/wallet`)))
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1)
  })

  it("refuses what is not an order", async () => {
    expect((await buy({ item: "shield", wave: 9 })).status).toBe(400)
    expect((await buy(order(9.5))).status).toBe(400)
    expect((await buy(order(0))).status).toBe(400)
    expect((await buy(order(), "text/plain")).status).toBe(415)
    expect(royApi).not.toHaveBeenCalled()
  })

  const sellBack = (receipt: unknown, who = handle) => {
    handle = who
    return fetch(`${url}/api/roy/refunds`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receipt }),
    }).then((response) => response.json())
  }
  const bank = () => royApi.mockResolvedValueOnce(Response.json({ balance: 100_000 })).mockResolvedValueOnce(Response.json({ balance: 300 }))

  /** A weapon bought at the armoury of the first wave: its receipt and its transaction. */
  const bought = async () => {
    royApi.mockResolvedValueOnce(applied())
    const { receipt } = (await (await buy(order(1))).json()) as { receipt: string }
    const { transactionID } = sent(0)

    royApi.mockReset()
    return { receipt, transactionID }
  }

  it("pays a weapon back against its receipt, within the caps, across a restart", async () => {
    const store = await testing.open()

    handle = build(store)
    const { receipt, transactionID } = await bought()

    handle = build(store)
    bank()
    expect(await sellBack(receipt)).toEqual({ result: "paid", balance: 300 })
    expect(royApi.mock.calls.map(([address]) => new URL(address).pathname)).toEqual(["/bank", "/bank/payouts"])
    expect(sent(1)).toMatchObject({ discordID: "42", amount: 200, reason: "Pixel Siege : arme revendue (vague 1)" })

    const day = new Date(clock).toISOString().slice(0, 10)

    // Counted like the payout of a wave: it cannot be farmed.
    expect(await store.royEarned(day, "42")).toBe(200)
    expect(await store.royBudget(day)).toBe(1800)
    expect(await store.purchase(transactionID)).toMatchObject({ player: "42", item: "armory", price: 200, wave: 1, refundedAt: clock })
  })

  it("refuses a forged receipt without asking the bank", async () => {
    const { receipt } = await bought()

    const forged = `${Buffer.from('{"discordID":"43"}').toString("base64url")}.${receipt.split(".")[1]}`

    expect(await sellBack(`${receipt.slice(0, -2)}xx`)).toEqual({ result: "unavailable", balance: null })
    expect(await sellBack(forged)).toEqual({ result: "unavailable", balance: null })
    expect(await sellBack("nonsense")).toEqual({ result: "unavailable", balance: null })
    expect(royApi).not.toHaveBeenCalled()
  })

  it("refuses the receipt of another player", async () => {
    expect(await sellBack(await bought(), build(await testing.open(), Math.random, "43"))).toEqual({ result: "unavailable", balance: null })
    expect(royApi).not.toHaveBeenCalled()
  })

  it("pays a purchase back once", async () => {
    const { receipt } = await bought()

    bank()
    expect(await sellBack(receipt)).toMatchObject({ result: "paid" })
    expect(await sellBack(receipt)).toEqual({ result: "unavailable", balance: null })
    expect(royApi).toHaveBeenCalledTimes(2)
  })

  it("refuses a purchase older than a quarter of an hour", async () => {
    const receipt = await bought()

    clock += 16 * 60 * 1000
    expect(await sellBack(receipt)).toEqual({ result: "unavailable", balance: null })
    expect(royApi).not.toHaveBeenCalled()
  })

  it("refuses a refund the bank could not cover", async () => {
    const { receipt } = await bought()

    royApi.mockResolvedValueOnce(Response.json({ balance: 5000 }))
    expect(await sellBack(receipt)).toEqual({ result: "unavailable", balance: null })
    expect(royApi).toHaveBeenCalledTimes(1)
  })
})

describe("lootShare", () => {
  it("keeps the rich draws whole for the first ten waves, then shrinks them without vanishing", () => {
    expect(lootShare(1)).toBe(1)
    expect(lootShare(10)).toBe(1)
    // Wave 100: 186 zombies instead of 60, so each keeps about a fifth of its rich draws.
    expect(lootShare(100)).toBeCloseTo(0.22, 1)
    expect(lootShare(250)).toBeLessThan(lootShare(100))
    expect(lootShare(500)).toBe(0.08)
  })
})
