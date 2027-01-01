import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { createTelemetryApi } from "./telemetry-api.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

const testing = testStore("telemetry-api")
const stops: (() => Promise<void>)[] = []

afterEach(() => Promise.all(stops.splice(0).map((stop) => stop())))

const serve = async (signIn = false, userId?: string) => {
  const store = await testing.open()

  const handle = createTelemetryApi(store, () => (userId ? { id: userId, name: "", avatarUrl: "" } : null), signIn)
  const server = createServer((request, response) => {
    if (!handle(request, response)) response.writeHead(404).end()
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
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

/** A report of kills, as the game sends it in a mode. */
const killsOf = (mode: string, count: number) => ({
  kills: { "zombie-standard": count },
  details: [{ kind: "zombie-standard", weapon: "pistol", zone: "military", critical: false, count }],
  mode,
})

describe.skipIf(!TEST_DATABASE_URL)("telemetry API", () => {
  it("counts the zombies a player killed, alone and in a squad apart", async () => {
    const { store, post } = await serve(true, "42")

    await post("/api/telemetry/kills", killsOf("solo", 5))
    await post("/api/telemetry/kills", killsOf("solo", 3))
    await post("/api/telemetry/kills", killsOf("multiplayer", 20))

    expect((await store.playerCounters("discord:42", "solo")).kills).toBe(8)
    expect((await store.playerCounters("discord:42", "multiplayer")).kills).toBe(20)
  })

  it("counts the runs, won and lost, and keeps the wave a run stands on as it goes", async () => {
    const { store, post } = await serve(true, "42")

    await post("/api/telemetry/waves", { wave: 5, mode: "solo" })
    await post("/api/telemetry/waves", { wave: 4, mode: "solo" })
    expect((await store.playerCounters("discord:42", "solo")).bestWave).toBe(5)
    expect((await store.playerCounters("discord:42", "solo")).runs).toBe(0)

    await post("/api/telemetry/runs", { wave: 9, victory: false, mode: "solo" })
    await post("/api/telemetry/runs", { wave: 500, victory: true, mode: "multiplayer" })

    const solo = await store.playerCounters("discord:42", "solo")
    expect([solo.runs, solo.victories, solo.bestWave]).toEqual([1, 0, 9])
    const squad = await store.playerCounters("discord:42", "multiplayer")
    expect([squad.runs, squad.victories, squad.bestWave]).toEqual([1, 1, 500])
  })

  it("keeps what made the kills and where, for the day", async () => {
    const { store, post } = await serve(true, "42")

    const day = new Date().toISOString().slice(0, 10)
    const line = { kind: "zombie-standard", weapon: "pistol", zone: "military", critical: false, count: 2 }

    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 2 },
      details: [line],
      mode: "solo",
    })
    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 1 },
      details: [{ ...line, count: 1 }],
      mode: "solo",
    })
    await post("/api/telemetry/kills", {
      kills: { "zombie-standard": 1 },
      details: [{ ...line, weapon: "wand" }],
      mode: "solo",
    })

    expect(await store.killDetails(day, "discord:42")).toEqual([{ ...line, count: 3 }])
    expect((await store.playerCounters("discord:42", "solo")).kills).toBe(3)
  })

  it("refuses strangers, lies and a report that says not how it was played", async () => {
    const closed = await serve(true)
    expect((await closed.post("/api/telemetry/kills", killsOf("solo", 1))).status).toBe(401)

    const open = await serve()
    // A kind nobody ever met is nothing to count, not a lie.
    expect((await open.post("/api/telemetry/kills", killsOf("solo", 1))).status).toBe(204)
    expect(
      (
        await open.post("/api/telemetry/kills", {
          ...killsOf("solo", 1),
          kills: { "zombie-standard": -5 },
        })
      ).status,
    ).toBe(400)
    // Alone or in a squad: a report that says neither, or something else, counts nowhere.
    expect(
      (
        await open.post("/api/telemetry/kills", {
          kills: { "zombie-standard": 1 },
          details: [],
        })
      ).status,
    ).toBe(400)
    expect((await open.post("/api/telemetry/runs", { wave: 3, victory: true, mode: "co-op" })).status).toBe(400)
    expect((await open.post("/api/telemetry/runs", { wave: 999, victory: false, mode: "solo" })).status).toBe(400)
    expect((await open.post("/api/telemetry/runs", { wave: 3, victory: "yes", mode: "solo" })).status).toBe(400)
    expect((await open.post("/api/telemetry/waves", { wave: 0, mode: "solo" })).status).toBe(400)
    expect((await open.post("/api/telemetry/waves", { wave: 3, mode: "solo" })).status).toBe(204)
  })

  it("slows a player down", async () => {
    const { post } = await serve(true, "42")

    const answers = await Promise.all(Array.from({ length: 31 }, () => post("/api/telemetry/kills", killsOf("solo", 1))))
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1)
  })
})
