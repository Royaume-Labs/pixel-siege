// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { BOOST_REFUSALS } from "@/engine/server/refusals"
import { useBoosts } from "@/engine/server/use-boosts"

afterEach(() => vi.unstubAllGlobals())

const mount = () => {
  let latest: ReturnType<typeof useBoosts> | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useBoosts()
    return null
  }
  return {
    show: () => act(async () => root.render(createElement(Probe))),
    get: () => latest!,
    unmount: () => act(() => root.unmount()),
  }
}

/** A server answering what is asked of it, once per call; a lost answer never comes. */
const serve = (
  ...answers: {
    status?: number
    body?: object
    lost?: boolean
  }[]
) => {
  const calls: {
    url: string
    init?: RequestInit
  }[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      const answer = answers[calls.length - 1]

      if (!answer || answer.lost) throw new TypeError("Failed to fetch")

      return Response.json(answer.body ?? {}, { status: answer.status })
    }),
  )
  return calls
}

const HELD = [
  { id: "xp-30", count: 2 },
  { id: "xp-60", count: 0 },
  { id: "xp-180", count: 1 },
]

test("reads what the player holds, what runs and what each costs, then buys and starts through the server", async () => {
  const calls = serve(
    {
      status: 200,
      body: {
        stock: HELD,
        running: { id: "xp-60", endsAt: 10 },
        prices: { "xp-30": 200, "xp-60": 350, "xp-180": 900 },
      },
    },
    {
      status: 200,
      body: { result: "paid", balance: 4_800, stock: HELD },
    },
    {
      status: 200,
      body: {
        running: { id: "xp-30", endsAt: 20 },
        stock: [{ id: "xp-30", count: 1 }],
      },
    },
  )
  const hook = mount()
  await hook.show()
  expect(hook.get().stock).toBeNull()

  await act(async () => hook.get().refresh())
  expect(hook.get().stock?.get("xp-30")).toBe(2)
  expect(hook.get().running).toEqual({ id: "xp-60", endsAt: 10 })
  expect(hook.get().prices?.["xp-180"]).toBe(900)

  expect(await act(async () => hook.get().buy("xp-180"))).toBe(true)
  expect(hook.get().error).toBe("")
  expect(hook.get().buying).toBe(false)

  expect(await act(async () => hook.get().start("xp-30"))).toBe(true)
  expect(hook.get().running).toEqual({ id: "xp-30", endsAt: 20 })
  // What is held after is the server's count, read again from its answer.
  expect(hook.get().stock?.get("xp-30")).toBe(1)
  expect(hook.get().startError).toBe("")

  // The server is told the boost alone.
  expect(calls.map(({ url }) => url)).toEqual(["/api/shop/boosts", "/api/shop/boosts", "/api/boosts/start"])
  expect(JSON.parse(calls[1]!.init!.body as string)).toEqual({ boost: "xp-180" })
  expect(JSON.parse(calls[2]!.init!.body as string)).toEqual({ boost: "xp-30" })
  hook.unmount()
})

test("says each refusal as the shop does, and keeps what it had", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
  const hook = mount()
  await hook.show()

  for (const [answer, message] of [
    [
      {
        status: 402,
        body: { error: "insufficient" },
      },
      BOOST_REFUSALS.insufficient,
    ],
    [
      {
        status: 404,
        body: { error: "unknown-player" },
      },
      BOOST_REFUSALS["unknown-player"],
    ],
    [
      {
        status: 503,
        body: { error: "no-roy" },
      },
      BOOST_REFUSALS["unknown-player"],
    ],
    // The route itself missing answers 404 with no such body.
    [
      {
        status: 404,
        body: { error: "nope" },
      },
      BOOST_REFUSALS.failed,
    ],
    [
      {
        status: 409,
        body: { error: "running" },
      },
      BOOST_REFUSALS.running,
    ],
    [
      {
        status: 409,
        body: { error: "empty" },
      },
      BOOST_REFUSALS.empty,
    ],
    [
      {
        status: 500,
        body: {},
      },
      BOOST_REFUSALS.failed,
    ],
    [{ lost: true }, BOOST_REFUSALS.failed],
  ] as const) {
    serve(answer)
    expect(await act(async () => hook.get().buy("xp-30"))).toBe(false)
    expect(hook.get().error).toBe(message)
    expect(hook.get().buying).toBe(false)

    serve(answer)
    expect(await act(async () => hook.get().start("xp-30"))).toBe(false)
    expect(hook.get().startError).toBe(message)
    expect(hook.get().starting).toBe(false)
  }

  expect(hook.get().stock).toBeNull()
  expect(hook.get().running).toBeNull()
  hook.unmount()
  consoleError.mockRestore()
})
