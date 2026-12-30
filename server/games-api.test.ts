import { mkdtempSync, rmSync } from "node:fs"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { SavedGame } from "@/shared/types/saved-game"
import { gamePlayerOf, handleGameRequest, storedSecret, type Identify } from "./games-api.ts"
import type { GameStore } from "./game-store.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const game: SavedGame = {
  seed: "ALPHA",
  difficulty: "normal",
  wave: 4,
  score: 900,
  weapons: [{ id: "pistol", rarity: 1, mag: 7, ammo: 30 }],
  mods: ["vampire"],
  guard: 25,
}

const testing = testStore("games-api")

describe("the key of an installation", () => {
  it("draws the key of an installation once", () => {
    const folder = mkdtempSync(join(tmpdir(), "pixel-siege-"))
    const secret = storedSecret(folder)
    expect(secret).toMatch(/^[0-9a-f]{64}$/)
    expect(storedSecret(folder)).toBe(secret)
    rmSync(folder, { recursive: true })
  })
})

describe.skipIf(!TEST_DATABASE_URL)("saved games", () => {
  let now = 0
  let store: GameStore
  let server: Server
  let url: string

  beforeAll(async () => {
    store = await testing.open({
      now: () => now,
      secret: "test",
    })
    server = createServer((request, response) => {
      if (!handleGameRequest(store, request, response)) response.end("other")
    })
    await new Promise<void>((resolve) => server.listen(0, resolve))
    url = `http://localhost:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    server.close()
    await store.close()
  })

  const send = (method: string, path: string, body?: unknown) => fetch(url + path, { method, body: body ? JSON.stringify(body) : undefined })

  it("keeps a game, updates it and forgets it", async () => {
    const created = await send("POST", "/api/games", game)
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }
    const path = `/api/games/${id}`

    await send("PUT", path, { ...game, wave: 5 })
    expect(await (await send("GET", path)).json()).toMatchObject({ wave: 5 })

    expect((await send("DELETE", path)).status).toBe(204)
    expect((await send("GET", path)).status).toBe(404)
  })

  it("refuses what is not a game", async () => {
    const bad = { ...game, wave: 0 }
    expect((await send("POST", "/api/games", bad)).status).toBe(400)
    const huge = { ...game, seed: "x".repeat(20_000) }
    expect((await send("POST", "/api/games", huge)).status).toBe(400)
  })

  it("keeps a game whose weapon carries an attachment on each of the mounts of the game, and gives it back whole", async () => {
    const attachments = {
      sight: "scope-x2",
      muzzle: "suppressor",
      barrel: "long-barrel",
      underbarrel: "vertical-grip",
      magazine: "drum-magazine",
      "rear-grip": "weighted-grip",
      stock: "folding-stock",
      side: "laser",
      fire: "burst-selector",
      buttplate: "recoil-pad",
    }
    const created = await send("POST", "/api/games", {
      ...game,
      weapons: [{ id: "heavy-assault-rifle", rarity: 2, mag: 68, ammo: 240, attachments }, ...game.weapons],
    })
    expect(created.status).toBe(201)

    const { id } = (await created.json()) as { id: string }
    expect(((await (await send("GET", `/api/games/${id}`)).json()) as SavedGame).weapons[0]).toMatchObject({ attachments })
    expect((await send("DELETE", `/api/games/${id}`)).status).toBe(204)
  })

  it("refuses a game larger than 256 KiB", async () => {
    const huge = { ...game, seed: "x".repeat(256 * 1024) }
    expect((await send("POST", "/api/games", huge)).status).toBe(400)
  })

  it("leaves other requests alone", async () => {
    expect(await (await send("GET", "/api/maps")).text()).toBe("other")
  })

  it("deletes the games unused for too long", async () => {
    now = 0
    const old = (await store.create("{}"))!

    const kept = (await store.create("{}"))!
    now = 40 * 24 * 60 * 60 * 1000
    await store.read(kept)
    expect(await store.purge(30)).toBe(1)
    expect(await store.read(old)).toBeNull()
    expect(await store.read(kept)).toBe("{}")
  })
})

describe.skipIf(!TEST_DATABASE_URL)("one save per player", () => {
  const userOf = (request: { headers: { cookie?: string } }) =>
    request.headers.cookie === "member"
      ? { id: "1", name: "A", avatarUrl: "" }
      : request.headers.cookie === "mate"
        ? { id: "2", name: "B", avatarUrl: "" }
        : null
  // Where sign-in is configured, a cookie names a member; where it is not, only the player cookie does.
  let signedIn = false
  const identify: Identify = (request, headers) => gamePlayerOf(userOf, signedIn)(request, headers)
  let store: GameStore
  let server: Server
  let url: string

  beforeAll(async () => {
    store = await testing.open({ secret: "test" })
    server = createServer((request, response) => {
      if (!handleGameRequest(store, request, response, identify)) response.end("other")
    })
    await new Promise<void>((resolve) => server.listen(0, resolve))
    url = `http://localhost:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    server.close()
    await store.close()
  })

  const send = (method: string, path: string, body?: unknown, cookie?: string) =>
    fetch(url + path, {
      method,
      body: body ? JSON.stringify(body) : undefined,
      headers: { ...(cookie && { Cookie: cookie }) },
    })

  /** A browser that keeps its cookie, as a real one does. */
  const browser = () => {
    let cookie = ""
    const call = async (method: string, path: string, body?: unknown) => {
      const response = await send(method, path, body, cookie || undefined)

      cookie ||= response.headers.get("set-cookie")?.split(";")[0] ?? ""
      return response
    }
    return {
      call,
      cookie: () => cookie,
    }
  }
  const save = async (call: ReturnType<typeof browser>["call"], body: unknown = game) => {
    const response = await call("POST", "/api/games", body)

    return {
      response,
      body: (await response.json()) as { id?: string },
      id: "",
    }
  }

  it("refuses a second save of a player, and says which one they hold", async () => {
    const one = browser()
    const first = await save(one.call)

    const held = first.body.id!

    expect(first.response.status).toBe(201)
    const second = await save(one.call, { ...game, wave: 9 })

    expect(second.response.status).toBe(409)
    expect(second.body).toEqual({
      error: "already-held",
      game: { id: held, difficulty: "normal", wave: 4, score: 900 },
    })
    // Nothing was replaced: the first save is the one held, as it was.
    expect(await (await one.call("GET", `/api/games/${held}`)).json()).toMatchObject({ wave: 4 })

    // A run finished is deleted, and the next one can be saved.
    expect((await one.call("DELETE", `/api/games/${held}`)).status).toBe(204)
    const next = await save(one.call, { ...game, wave: 9 })

    expect(next.response.status).toBe(201)
    expect(next.body.id).not.toBe(held)
    expect(await store.heldGame(`anonymous:${one.cookie().split("=")[1]}`)).toEqual({ id: next.body.id, difficulty: "normal", wave: 9, score: 900 })
  })

  it("keeps a save for its player alone", async () => {
    signedIn = true
    const mine = await send("POST", "/api/games", game, "member")

    const { id } = (await mine.json()) as { id: string }
    const path = `/api/games/${id}`

    expect(mine.status).toBe(201)
    expect((await send("GET", path, undefined, "member")).status).toBe(200)
    // Another member reads, resumes and forgets nothing of it: not even that it is there.
    expect((await send("GET", path, undefined, "mate")).status).toBe(404)
    expect((await send("PUT", path, { ...game, wave: 6 }, "mate")).status).toBe(404)
    expect((await send("DELETE", path, undefined, "mate")).status).toBe(404)
    expect(await (await send("GET", path, undefined, "member")).json()).toMatchObject({ wave: 4 })
    // A browser with no cookie at all is nobody too.
    expect((await send("GET", path)).status).toBe(404)
    expect((await send("POST", "/api/games", game, "mate")).status).toBe(201)
    expect((await send("POST", "/api/games", game, "mate")).status).toBe(409)
    signedIn = false
  })

  it("leaves a save of before, with no player, open to whoever holds its id", async () => {
    const id = (await store.create(JSON.stringify(game)))!
    expect(await store.read(id)).toMatch(/"wave":4/)
    expect(await store.read(id, "discord:1")).toMatch(/"wave":4/)
    expect(await store.read(id, null)).toMatch(/"wave":4/)
    expect((await send("GET", `/api/games/${id}`, undefined, "member")).status).toBe(200)
    expect((await send("GET", `/api/games/${id}`)).status).toBe(200)
    // It is nobody's: whoever holds its id updates it and forgets it, as before.
    expect((await send("PUT", `/api/games/${id}`, { ...game, wave: 7 }, "member")).status).toBe(204)
    expect((await send("DELETE", `/api/games/${id}`, undefined, "member")).status).toBe(204)
    expect(await store.read(id)).toBeNull()
  })

  it("reads the ownership back in the store", async () => {
    const id = (await store.create(JSON.stringify(game), "discord:9"))!

    expect(await store.heldGame("discord:9")).toEqual({ id, difficulty: "normal", wave: 4, score: 900 })
    expect(await store.create("{}", "discord:9")).toBeNull()
    expect(await store.read(id, "discord:9")).toMatch(/"wave":4/)
    expect(await store.read(id, "discord:8")).toBeNull()
    expect(await store.update(id, "{}", "discord:8")).toBe(false)
    expect(await store.remove(id, "discord:8")).toBe(false)
    expect(await store.remove(id, "discord:9")).toBe(true)
    expect(await store.heldGame("discord:9")).toBeNull()
  })
})
