import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { createStatsApi } from "./stats-api.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("stats-api")
const stops: (() => Promise<void>)[] = []

afterEach(() => Promise.all(stops.splice(0).map((stop) => stop())))

const serve = async (signIn = false, userId?: string) => {
  const store = await testing.open()

  const handle = createStatsApi(store, () => (userId ? { id: userId, name: "", avatarUrl: "" } : null), signIn)
  const server = createServer((request, response) => {
    if (!handle(request, response)) response.writeHead(404).end()
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  stops.push(async () => {
    server.close()
    await store.close()
  })
  const { port } = server.address() as AddressInfo
  const url = `http://localhost:${port}/api/stats/royaume`
  const post = (body: object, cookie = "") =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(body),
    })
  return { url, post }
}

describe.skipIf(!TEST_DATABASE_URL)("statistics API", () => {
  it("keeps the best wave of each player", async () => {
    const { url, post } = await serve()

    const first = await post({ wave: 7, completed: false })

    const cookie = first.headers.get("set-cookie")!.split(";")[0]
    await post({ wave: 2, completed: false }, cookie)
    await post({ wave: 500, completed: true })
    expect(await (await fetch(url)).json()).toEqual({
      players: 2,
      completed: 1,
      waves: [
        [7, 1],
        [500, 1],
      ],
    })
  })

  it("counts a Discord member once, whatever the browser", async () => {
    const { post } = await serve(true, "42")
    await post({ wave: 3, completed: false })
    const answer = await post({ wave: 4, completed: true })
    // Not the last wave: the chapter is not finished.
    expect(await answer.json()).toEqual({
      players: 1,
      completed: 0,
      waves: [[4, 1]],
    })
  })

  it("refuses strangers and waves that do not exist", async () => {
    const closed = await serve(true)
    expect((await closed.post({ wave: 1, completed: false })).status).toBe(401)
    const open = await serve()

    for (const wave of [0, 501, 1.5, "3"]) {
      expect((await open.post({ wave, completed: false })).status).toBe(400)
    }

    expect((await fetch(open.url.replace("royaume", "lune"))).status).toBe(404)
  })

  it("slows a member down", async () => {
    const { post } = await serve(true, "42")
    // Each report writes to the store: a member cannot rally the disk.
    const answers = await Promise.all(Array.from({ length: 31 }, () => post({ wave: 5, completed: false })))
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1)
  })
})
