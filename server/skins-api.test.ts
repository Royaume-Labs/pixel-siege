import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { skinPrice } from "@/game/data/skins"
import { createBank } from "./bank.ts"
import { createSkinsApi } from "./skins-api.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("skins-api")
const servers: Server[] = []

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A bank that applies each transaction once, like the ROY API. */
const bank = (balance: number) => {
  const applied = new Set<string>()
  const state = { balance, lost: false, payments: 0 }
  const send = (async (url: string, init: RequestInit) => {
    if (!init.body) return Response.json({ balance: state.balance })

    const { transactionID, amount } = JSON.parse(String(init.body))
    state.payments++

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

const start = async ({ roy = true, send = bank(45_000).send, signIn = true } = {}) => {
  const store = await testing.open()

  const api = createSkinsApi(
    store,
    (request) => (request.headers.cookie === "member" ? { id: "1", name: "A", avatarUrl: "" } : null),
    signIn,
    createBank(store, roy ? { apiKey: "k", url: "", dailyReward: 0, bankShare: 0 } : null, { fetch: send }),
  )
  const server = createServer((request, response) => {
    api.handle(request, response)
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  let cookie = signIn ? "member" : ""
  const call = async (path: string, method = "GET", body?: object) => {
    const response = await fetch(url + path, {
      method,
      headers: { Cookie: cookie, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
    })
    cookie ||= response.headers.get("set-cookie")?.split(";")[0] ?? ""
    return response
  }
  const account = async () => (await call("/api/skins")).json()
  const buy = (skin: string, extra = {}) => call("/api/skins/purchases", "POST", { weapon: "rifle", skin, ...extra })
  const wear = (skin: string) => call("/api/skins/worn", "PUT", { weapon: "rifle", skin })
  const worn = () =>
    api.wornBy({
      headers: { cookie },
    } as never)
  return { call, account, buy, wear, worn }
}

describe.skipIf(!TEST_DATABASE_URL)("skin shop", () => {
  it("sells at the price of the server and only then lets it be worn", async () => {
    const shop = await start()
    await shop.account()
    expect((await shop.wear("sakura")).status).toBe(403)
    const bought = await shop.buy("sakura", { price: 0 })
    expect(await bought.json()).toEqual({ result: "paid" })
    expect((await shop.wear("sakura")).status).toBe(204)
    expect(await shop.worn()).toEqual({ rifle: "sakura" })
    expect(await shop.account()).toEqual({
      currency: "roy",
      balance: 45_000 - skinPrice("rifle", "sakura")!,
      owned: ["*:sakura"],
      equipped: { rifle: "sakura" },
    })
  })

  it("never sells twice, nor past the balance, nor what does not exist", async () => {
    const shop = await start()
    await shop.account()
    await shop.buy("ebony-king")
    expect(await (await shop.buy("ebony-king")).json()).toEqual({ result: "owned" })
    expect((await shop.buy("base")).status).toBe(400)
    expect((await shop.buy("nope")).status).toBe(400)
    await shop.buy("ancient-forest")
    expect((await shop.account()).balance).toBe(45_000 - skinPrice("rifle", "ebony-king")! - skinPrice("rifle", "ancient-forest")!)
    await shop.buy("heist")
    await shop.buy("diamond")
    expect(await (await shop.buy("solid-gold")).json()).toEqual({ result: "insufficient" })
  })

  it("puts a universal skin on every weapon, a special one on its own", async () => {
    const shop = await start()
    await shop.account()
    const everywhere = (skin: string) => shop.call("/api/skins/worn", "PUT", { weapon: "*", skin })
    expect((await everywhere("sakura")).status).toBe(403)
    await shop.buy("sakura")
    await shop.buy("ebony-king")
    expect((await everywhere("sakura")).status).toBe(204)
    expect(await shop.worn()).toMatchObject({ rifle: "sakura", pistol: "sakura" })
    expect((await everywhere("ebony-king")).status).toBe(403)
    const other = { weapon: "pistol", skin: "ebony-king" }
    expect((await shop.call("/api/skins/worn", "PUT", other)).status).toBe(403)
  })

  it("refuses a stranger and a form sent by another site", async () => {
    const member = await start()
    expect((await member.call("/api/skins")).status).toBe(200)
    const stranger = await start({ roy: false, signIn: false })
    // No account yet: the shop was never opened.
    expect((await stranger.buy("sakura")).status).toBe(401)
    await stranger.account()
    const form = await member.call("/api/skins/purchases", "POST")
    expect(form.status).toBe(415)
  })

  it("sells nothing without a ROY key", async () => {
    const shop = await start({ roy: false, signIn: false })
    expect(await shop.account()).toMatchObject({ currency: "test", balance: null })
    expect((await shop.buy("sakura")).status).toBe(403)
    expect((await shop.account()).owned).toEqual([])
  })

  it("charges ROY once when the answer of the bank is lost", async () => {
    const roy = bank(5000)
    const shop = await start({ roy: true, send: roy.send, signIn: true })
    roy.state.lost = true
    expect((await shop.buy("sakura")).status).toBe(502)
    expect((await shop.account()).owned).toEqual([])
    expect((await shop.wear("sakura")).status).toBe(403)
    roy.state.lost = false
    expect(await (await shop.buy("sakura")).json()).toEqual({ result: "paid" })
    expect(roy.state.balance).toBe(5000 - skinPrice("rifle", "sakura")!)
    expect((await shop.account()).owned).toEqual(["*:sakura"])
  })

  it("gives nothing when the bank refuses", async () => {
    const roy = bank(10)
    const shop = await start({ roy: true, send: roy.send, signIn: true })
    expect(await (await shop.buy("sakura")).json()).toEqual({ result: "insufficient" })
    expect((await shop.account()).owned).toEqual([])
  })

  it("makes one purchase at a time", async () => {
    const roy = bank(50_000)
    const shop = await start({ roy: true, send: roy.send, signIn: true })

    const answers = await Promise.all([
      shop.buy("sakura"),
      shop.buy("sakura"),
    ])
    expect(answers.map(({ status }) => status)).toContain(200)
    expect(roy.state.balance).toBe(50_000 - skinPrice("rifle", "sakura")!)
  })
})
