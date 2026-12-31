// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import type { CrateDrop } from "@/game/data/crates"
import { skinFile } from "@/game/data/skins"
import { BODY_PICTURE, piecePicture } from "@/game/data/wardrobe-pictures"
import { crateLayers, cratePicture, CRATE_REFUSALS, useCrates, visualDraw } from "@/ui/hooks/use-crates"

afterEach(() => vi.unstubAllGlobals())

const mount = () => {
  let latest: ReturnType<typeof useCrates> | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useCrates()
    return null
  }
  return {
    show: () => act(async () => root.render(createElement(Probe))),
    get: () => latest!,
    unmount: () => act(() => root.unmount()),
  }
}

/** What the server drew: the browser never draws a drop of its own. */
const DRAWN: readonly CrateDrop[] = [
  { kind: "skin", id: "dragon-royal", rarity: "epic", weapon: "rifle" },
  { kind: "boost", id: "xp-30", rarity: "common", weapon: null },
  { kind: "finish", id: "bone", rarity: "common", weapon: null },
]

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

test("buys a crate through the server, and gives back what it drew", async () => {
  const calls = serve({
    status: 200,
    body: { drops: DRAWN, balance: 400 },
  })
  const hook = mount()
  await hook.show()

  expect(hook.get().buying).toBe(false)
  expect(hook.get().error).toBe("")

  const drops = await act(async () => hook.get().buyCrate("royal"))

  expect(drops).toEqual(DRAWN)
  expect(hook.get().error).toBe("")
  expect(hook.get().buying).toBe(false)
  // The server is told the crate alone: never a rarity, a drop or a result.
  expect(calls).toHaveLength(1)
  expect(calls[0]!.url).toBe("/api/shop/crates")
  expect(calls[0]!.init?.method).toBe("POST")
  expect(JSON.parse(calls[0]!.init!.body as string)).toEqual({ crate: "royal" })
  hook.unmount()
})

test("refused, says why as the player reads it, and opens nothing", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
  const hook = mount()
  await hook.show()

  for (const [answer, message] of [
    [
      {
        status: 402,
        body: { error: "insufficient" },
      },
      CRATE_REFUSALS.insufficient,
    ],
    [
      {
        status: 503,
        body: { error: "no-roy" },
      },
      CRATE_REFUSALS["unknown-player"],
    ],
    [
      {
        status: 404,
        body: { error: "unknown-player" },
      },
      CRATE_REFUSALS["unknown-player"],
    ],
    // The route itself missing answers 404 with no such body: a shop that cannot be reached, not an account to connect.
    [
      {
        status: 404,
        body: { error: "nope" },
      },
      CRATE_REFUSALS.failed,
    ],
    [{ status: 404 }, CRATE_REFUSALS.failed],
    [
      {
        status: 400,
        body: { error: "unknown-crate" },
      },
      CRATE_REFUSALS.failed,
    ],
    [
      {
        status: 409,
        body: { error: "under-way" },
      },
      CRATE_REFUSALS.failed,
    ],
    [
      {
        status: 500,
        body: {},
      },
      CRATE_REFUSALS.failed,
    ],
    [{ lost: true }, CRATE_REFUSALS.failed],
    [
      {
        status: 200,
        body: {},
      },
      CRATE_REFUSALS.failed,
    ],
    [
      {
        status: 200,
        body: { drops: 3 },
      },
      CRATE_REFUSALS.failed,
    ],
  ] as const) {
    serve(answer)

    expect(await act(async () => hook.get().buyCrate("noble"))).toBeNull()
    expect(hook.get().error).toBe(message)
    expect(hook.get().buying).toBe(false)
  }

  hook.unmount()
  consoleError.mockRestore()
})

test("says the three refusals in French", () => {
  expect(CRATE_REFUSALS).toEqual({
    insufficient: "Pas assez de ROY.",
    "unknown-player": "Aucun compte ROY : connectez-vous d’abord au casino.",
    failed: "La boutique ne répond pas. Réessayez dans un instant.",
  })
})

test("gives every kind its picture: a skin its icon, a finish and a boost the picture the delivery brought, a piece its layers over the bare soldier", () => {
  expect(cratePicture({ kind: "finish", id: "blood", weapon: null, rarity: "rare" })).toBe("/assets/pictures/finishes/blood.png")
  expect(cratePicture({ kind: "finish", id: "not-a-finish", weapon: null, rarity: "rare" })).toBeUndefined()
  expect(cratePicture({ kind: "skin", id: "dragon-royal", weapon: "rifle", rarity: "epic" })).toBe(skinFile("rifle", "dragon-royal", "-icon"))
  expect(cratePicture({ kind: "boost", id: "xp-60", weapon: null, rarity: "rare" })).toBe("/assets/pictures/boosts/xp-60.png")
  expect(cratePicture({ kind: "boost", id: "not-a-boost", weapon: null, rarity: "rare" })).toBeUndefined()

  // A piece has no picture of its own: the piece over the body, in layers, as the vestiaire shows it.
  const piece = { kind: "piece", id: "knights_helmet_01", weapon: null, rarity: "epic" } as const
  expect(cratePicture(piece)).toBeUndefined()
  expect(crateLayers(piece).map(({ src }) => src)).toEqual([BODY_PICTURE, piecePicture("knights_helmet_01")])
  expect(crateLayers({ kind: "skin", id: "dragon-royal", weapon: "rifle", rarity: "epic" })).toEqual([])
})

test("sells no second crate while the first opens: nothing is even asked until it is released", async () => {
  const calls = serve(
    {
      status: 200,
      body: { drops: DRAWN },
    },
    {
      status: 200,
      body: {
        drops: [],
      },
    },
  )
  const hook = mount()
  await hook.show()

  expect(hook.get().busy).toBe(false)
  await act(async () => hook.get().buyCrate("royal"))
  expect(hook.get().busy).toBe(true)

  expect(await act(async () => hook.get().buyCrate("noble"))).toBeNull()
  expect(calls).toHaveLength(1)
  expect(hook.get().error).toBe("")

  act(() => hook.get().release())
  expect(hook.get().busy).toBe(false)
  expect(await act(async () => hook.get().buyCrate("noble"))).toEqual([])
  expect(calls).toHaveLength(2)

  hook.unmount()
})

test("draws for the eye alone: the same seed gives the same draw, another seed another, none of them the draw of the game", () => {
  const first = visualDraw("crate-ribbon:royal:skin:x")
  const again = visualDraw("crate-ribbon:royal:skin:x")
  const other = visualDraw("crate-ribbon:royal:skin:y")
  const drawn = Array.from({ length: 8 }, () => first())

  expect(drawn).toEqual(Array.from({ length: 8 }, () => again()))
  expect(drawn).not.toEqual(Array.from({ length: 8 }, () => other()))
  expect(drawn.every((value) => value >= 0 && value < 1)).toBe(true)
  expect(new Set(drawn).size).toBe(8)
})
