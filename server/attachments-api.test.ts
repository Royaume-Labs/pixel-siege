import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cumulativeXp } from "@/game/data/progression"
import { createBank, type RoyConfig } from "./bank.ts"
import { createAttachmentsApi } from "./attachments-api.ts"
import { createProfileApi, type Class, type Profile } from "./profile-api.ts"
import { createQueue } from "./route-scaffold.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

// The MP5 and a GLOCK 17 redone with their parts: what each weapon takes is read there.
vi.mock("@/game/data/attachment-models.json", async () => ({ default: (await import("./test-attachment-style.ts")).ATTACHMENT_STYLE }))

const testing = testStore("attachments-api")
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

/** The attachments of the locker: the shop that sells them and the profile that mounts them. */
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
  const attachments = createAttachmentsApi(store, userOf, true, createBank(store, roy, { fetch: send }), { queue })
  const server = createServer((request, response) => {
    if (profile.handle(request, response) || attachments.handle(request, response)) return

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
  const buy = (attachment: string) => post("/api/shop/attachments", { attachment })
  const mount = (slot: number, weapon: "main" | "side", mount: string, attachment: string | null) =>
    post("/api/profile/attachments", { slot, weapon, mount, attachment })
  /** What a profile says is mounted on the `weapon` of the first class. */
  const mounted = async (answer: Promise<Profile> | Profile, weapon: "main" | "side") => classOf(await answer)![weapon].attachments
  return { store, call, post, buy, mount, read, classOf, mounted }
}

describe.skipIf(!TEST_DATABASE_URL)("the attachments of the locker", () => {
  it("sells for ROY what ROY buys, once, and writes the player as the owner once the bank said paid", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    expect(await (await shop.buy("scope-x2")).json()).toEqual({
      result: "paid",
      balance: 45_000 - 900,
      owned: ["scope-x2"],
    })
    expect(roy.state.payments).toBe(1)
    expect(roy.state.reasons).toEqual(["Pixel Siege : accessoire Lunette ×2"])
    expect((await shop.store.attachments(MEMBER, "roy")).map(({ attachment, price, owned }) => ({ attachment, price, owned }))).toEqual([
      { attachment: "scope-x2", price: 900, owned: true },
    ])
    expect(await shop.store.pendingOrder(MEMBER)).toBeNull()
    expect((await shop.read()).attachments.owned).toEqual(["scope-x2"])

    // Bought already: nothing is paid twice for one attachment.
    expect(await (await shop.buy("scope-x2")).json()).toEqual({ error: "owned" })
    expect(roy.state.payments).toBe(1)
    expect((await shop.read()).attachments.owned).toEqual(["scope-x2"])
    await shop.store.close()
  })

  it("sells nothing a level opens, nor without ROY, nor to a player the bank does not know, nor on a bad body", async () => {
    const poor = await start({ send: bank(10).send })

    expect((await poor.buy("drum-magazine")).status).toBe(402)
    expect(await poor.store.attachments(MEMBER, "roy")).toEqual([])
    expect(await poor.store.pendingOrder(MEMBER)).toBeNull()
    expect((await poor.post("/api/shop/attachments", { attachment: "suppressor" })).status).toBe(400)
    expect((await poor.post("/api/shop/attachments", { attachment: "nowhere" })).status).toBe(400)
    expect((await poor.post("/api/shop/attachments", {})).status).toBe(400)
    expect((await poor.post("/api/shop/attachments", { attachment: "suppressor" }, "text/plain")).status).toBe(415)
    expect((await poor.call("/api/shop/attachments", "POST", { attachment: "suppressor" }, "application/json", false)).status).toBe(401)
    expect((await poor.call("/api/shop/attachments")).status).toBe(405)
    await poor.store.close()

    const elsewhere = bank(45_000)
    elsewhere.state.refused = true
    const unknown = await start({ send: elsewhere.send })
    expect(await (await unknown.buy("handguard")).json()).toEqual({ error: "unknown-player" })
    expect(await unknown.store.attachments(MEMBER, "roy")).toEqual([])
    await unknown.store.close()

    const bare = await start({ roy: null })
    expect((await bare.buy("handguard")).status).toBe(503)
    await bare.store.close()
  })

  it("charges once and writes once when the answer of the bank is lost", async () => {
    const roy = bank(5000)
    const shop = await start({ send: roy.send })
    roy.state.lost = true

    expect((await shop.buy("extended-magazine")).status).toBe(502)
    expect(await shop.store.attachments(MEMBER, "roy")).toEqual([])
    expect(await shop.store.pendingOrder(MEMBER)).toMatchObject({ key: "attachment:extended-magazine" })

    roy.state.lost = false
    expect(await (await shop.buy("extended-magazine")).json()).toMatchObject({
      result: "paid",
      balance: 5000 - 600,
      owned: ["extended-magazine"],
    })
    expect(roy.state.balance).toBe(5000 - 600)
    expect(await shop.store.attachments(MEMBER, "roy")).toEqual([{ attachment: "extended-magazine", price: 600, transaction: expect.any(String), owned: true }])
    await shop.store.close()
  })

  it("mounts on a weapon of a class what its level opens or its ROY bought, and takes it off", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    const answer = (response: Response) => response.json() as Promise<Profile>

    // Level 6: the submachine gun, common; the compensator opens at 3, the laser at 2.
    const first = await shop.mount(1, "main", "muzzle", "compensator")

    expect(first.status).toBe(200)
    expect((await answer(first)).classes[0]).toMatchObject({
      main: {
        id: "smg",
        rarity: 0,
        tunes: {},
        attachments: { muzzle: "compensator" },
      },
    })
    expect((await shop.store.classes(MEMBER))[0]!.main.attachments).toEqual({ muzzle: "compensator" })

    expect(await shop.mounted(answer(await shop.mount(1, "main", "side", "laser")), "main")).toEqual({ muzzle: "compensator", side: "laser" })

    // A bought one, once it is the player's: not before.
    expect(await answer(await shop.mount(1, "main", "sight", "scope-x2"))).toEqual({ error: "locked" })
    expect((await shop.buy("scope-x2")).status).toBe(200)
    expect(await shop.mounted(answer(await shop.mount(1, "main", "sight", "scope-x2")), "main")).toEqual({
      muzzle: "compensator",
      side: "laser",
      sight: "scope-x2",
    })

    // The sidearm of the small slot takes what is made for a handgun, and the main weapon keeps its own.
    expect(await shop.mounted(answer(await shop.mount(1, "side", "muzzle", "compensator")), "side")).toEqual({ muzzle: "compensator" })
    expect(await shop.mounted(await shop.read(), "main")).toEqual({ muzzle: "compensator", side: "laser", sight: "scope-x2" })

    // Off again: the others stay.
    expect(await shop.mounted(answer(await shop.mount(1, "main", "muzzle", null)), "main")).toEqual({ side: "laser", sight: "scope-x2" })
    expect((await shop.mount(1, "main", "muzzle", null)).status).toBe(200)
    expect((await shop.store.classes(MEMBER))[0]!.main.attachments).toEqual({ side: "laser", sight: "scope-x2" })
    await shop.store.close()
  })

  it("refuses what cannot be mounted: an attachment shut by the level, one not made for the weapon, a mount that is not one, a slot shut or empty", async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    // The suppressor opens at 8, the folding stock at 16.
    expect(await (await shop.mount(1, "main", "muzzle", "suppressor")).json()).toEqual({ error: "locked" })
    // A heavy stock is not made for the submachine gun; a drum for it, not for the pistol.
    expect((await shop.mount(1, "main", "stock", "heavy-stock")).status).toBe(400)
    expect((await shop.mount(1, "side", "magazine", "drum-magazine")).status).toBe(400)
    // A mount that is not one, or a name that is not an attachment's.
    expect((await shop.mount(1, "main", "nowhere", "compensator")).status).toBe(400)
    expect((await shop.mount(1, "main", "muzzle", "compensator:2")).status).toBe(400)
    expect(await (await shop.mount(2, "main", "muzzle", "compensator")).json()).toEqual({ error: "locked" })
    expect(await (await shop.mount(3, "main", "muzzle", "compensator")).json()).toEqual({ error: "locked" })
    expect((await shop.post("/api/profile/attachments", { slot: 1, weapon: "both", mount: "muzzle", attachment: "compensator" })).status).toBe(400)
    expect((await shop.post("/api/profile/attachments", { slot: 1, weapon: "main", mount: "muzzle" }, "text/plain")).status).toBe(415)
    expect((await shop.store.classes(MEMBER))[0]!.main.attachments).toEqual({})
    expect(roy.state.payments).toBe(0)
    await shop.store.close()

    // The second slot open at 20, and empty until a class is put in it.
    const veteran = await start({ level: 20 })
    expect((await veteran.mount(2, "main", "muzzle", "compensator")).status).toBe(404)
    // A fire mod goes on as the others, on the handgun that holds it; the submachine gun, made for no trigger job, refuses it.
    const profile = (response: Response) => response.json() as Promise<Profile>
    expect(await veteran.mounted(profile(await veteran.mount(1, "side", "fire", "trigger-job")), "side")).toEqual({ fire: "trigger-job" })
    expect((await veteran.mount(1, "main", "fire", "trigger-job")).status).toBe(400)
    await veteran.store.close()
  })
})
