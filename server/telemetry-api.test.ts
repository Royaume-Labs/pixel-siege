import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { createTelemetryApi } from "./telemetry-api.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("telemetry-api")
const stops: (() => Promise<void>)[] = []

afterEach(() => Promise.all(stops.splice(0).map((stop) => stop())))

async function serve(signIn = false, userId?: string) {
  const store = await testing.open()

  const handle = createTelemetryApi(store, () => (userId ? { id: userId, name: "", avatarUrl: "" } : null), signIn)
  const server = createServer((request, response) => {
    if (!handle(request, response)) response.writeHead(404).end()
  })
  await new Promise<void>((done) => server.listen(0, done))
  stops.push(async () => {
    server.close()
    await store.close()
  })
  const { port } = server.address() as AddressInfo
  return {
    store,
    post: (path: string, body: object, cookie = "") =>
      fetch(`http://localhost:${port}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie },
        body: JSON.stringify(body),
      }),
  }
}

describe.skipIf(!TEST_DATABASE_URL)("telemetry API", () => {
  it("counts the zombies a player killed", async () => {
    const { store, post } = await serve(true, "42")

    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 5, "zombie-runner": 2 },
    })
    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 3 },
    })

    expect((await store.playerCounters("discord:42")).kills).toBe(10)
  })

  it("counts the runs, won and lost", async () => {
    const { store, post } = await serve(true, "42")

    await post("/api/telemetry/runs", { wave: 9, victory: false })
    await post("/api/telemetry/runs", { wave: 500, victory: true })

    const counters = await store.playerCounters("discord:42")
    expect([counters.runs, counters.victories]).toEqual([2, 1])
  })

  it("keeps what made the kills and where, for the day", async () => {
    const { store, post } = await serve(true, "42")

    const day = new Date().toISOString().slice(0, 10)
    const line = { kind: "zombie-standard", weapon: "pistol", zone: "military", critical: false, count: 2 }

    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 2 },
      details: [line],
    })
    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 1 },
      details: [{ ...line, count: 1 }],
    })
    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 1 },
      details: [{ ...line, weapon: "wand" }],
    })

    expect(await store.killDetails(day, "discord:42")).toEqual([{ ...line, count: 3 }])
    expect((await store.playerCounters("discord:42")).kills).toBe(3)
  })

  it("refuses strangers and lies", async () => {
    const closed = await serve(true)
    expect(
      (
        await closed.post("/api/telemetry/kills", {
          kills: {},
        })
      ).status,
    ).toBe(401)

    const open = await serve()
    // A kind nobody ever met is nothing to count, not a lie.
    expect(
      (
        await open.post("/api/telemetry/kills", {
          kills: { dragon: 3 },
        })
      ).status,
    ).toBe(204)
    expect(
      (
        await open.post("/api/telemetry/kills", {
          kills: { "zombie-standard": -5 },
        })
      ).status,
    ).toBe(400)
    expect((await open.post("/api/telemetry/runs", { wave: 999, victory: false })).status).toBe(400)
    expect((await open.post("/api/telemetry/runs", { wave: 3, victory: "yes" })).status).toBe(400)
  })

  it("slows a player down", async () => {
    const { post } = await serve(true, "42")

    const answers = await Promise.all(
      Array.from({ length: 31 }, () =>
        post("/api/telemetry/kills", {
          kills: { "zombie-standard": 1 },
        }),
      ),
    )
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1)
  })
})
