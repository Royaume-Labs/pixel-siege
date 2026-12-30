// @vitest-environment jsdom
import { act, createElement } from "react"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import type { CrateDrop } from "@/game/data/crates"
import { skinFile } from "@/game/data/skins"
import { BODY_PICTURE, piecePicture } from "@/game/data/wardrobe-pictures"
import { crateLayers, cratePicture, CRATE_REFUSALS, RIBBON_CARDS, RIBBON_TRAVEL, ribbonRound, ribbonShift, ribbonSlot, ribbonSlide, useCrates, visualDraw, WHEEL_SLIDE_MS, WHEEL_TURN_MS } from "@/ui/hooks/use-crates"

afterEach(() => vi.unstubAllGlobals())

function mount() {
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
function serve(
  ...answers: {
    status?: number
    body?: object
    lost?: boolean
  }[]
) {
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

test("places the drops on the ribbon, a round's travel apart, none under the marker to begin with", () => {
  expect([0, 1, 2].map(ribbonSlot)).toEqual([RIBBON_TRAVEL, 2 * RIBBON_TRAVEL, 3 * RIBBON_TRAVEL])
  expect(ribbonSlot(2)).toBeLessThan(RIBBON_CARDS)
  // Every card of the strip is a place a card can take, and the drops' places are among them.
  expect(RIBBON_CARDS).toBeGreaterThan(ribbonSlot(2))
})

test("a round slides the card of the drop under the marker, as far as a round of the ring travelled, a little past then back", () => {
  const first = ribbonRound(0, ribbonSlot(0))
  expect(first.from).toBe(0)
  expect(first.final).toBe(RIBBON_TRAVEL)
  expect(first.travel).toBe(RIBBON_TRAVEL)
  expect(first.peak).toBe(first.final + 0.25)
  expect(first.duration).toBe(2500)
  // The next rounds slide as much, never back.
  const second = ribbonRound(first.final, ribbonSlot(1))
  expect(second.travel).toBe(RIBBON_TRAVEL)
  const third = ribbonRound(second.final, ribbonSlot(2))
  expect(third.travel).toBe(RIBBON_TRAVEL)
  // As far as the ring turned: three turns of it, a card and a gap each.
  expect(third.final).toBeGreaterThanOrEqual(45)

  // The strip alone moves: slid by the card's place, the card stands centred on the marker (the card is half a step over it).
  expect(ribbonShift(ribbonSlot(0))).toBe(`translateX(calc(var(--ribbon-step) * -${RIBBON_TRAVEL}.000))`)
  expect(ribbonShift(0)).toBe("translateX(calc(var(--ribbon-step) * 0.000))")
})

test("the ribbon keeps a gap of six pixels between two neighbours at every width, and never lets one overlap another: the cards keep their places, the strip alone slides", () => {
  const css = readFileSync(resolve(__dirname, "../styles/crates.css"), "utf8")
  const rule = (selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ""

  // A step is a card and six pixels: the card in units of the page, the gap in pixels, so the gap holds at every width.
  expect(rule(".crate-opening__stage")).toMatch(/--ribbon-step:\s*calc\(var\(--ribbon-card\) \+ 6px\)/)
  expect(rule(".crate-opening__stage")).toMatch(/--ribbon-card:\s*calc\(100 \* var\(--ui-unit\)\)/)
  // Every card sits at its place times the step, less half a card: neighbours a step apart, so six pixels apart, always.
  expect(rule(".crate-item")).toMatch(/left:\s*calc\(var\(--i, 0\) \* var\(--ribbon-step\) - var\(--ribbon-card\) \/ 2\)/)
  expect(rule(".crate-item")).not.toMatch(/transform/)
  // The strip alone is transformed, from the middle of the stage: the card it slid on stands centred before the crate.
  expect(rule(".crate-ribbon__track")).toMatch(/transform:/)
  expect(rule(".crate-ribbon__track")).toMatch(/left:\s*50%/)
  // The window cuts what leaves it at the stage's edges, and the stage cuts the rest.
  expect(rule(".crate-ribbon")).toMatch(/overflow:\s*hidden/)
  expect(rule(".crate-ribbon")).toMatch(/left:\s*0/)
  expect(rule(".crate-ribbon")).toMatch(/right:\s*0/)
  expect(rule(".crate-opening__stage")).toMatch(/overflow:\s*hidden/)
})

test("the ribbon passes under the crate, which stays whole, and never over the won cards nor the button", () => {
  const css = readFileSync(resolve(__dirname, "../styles/crates.css"), "utf8")
  const rule = (selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ""
  const units = (value: string, name: string) => Number(/-?\d+/.exec(value.match(new RegExp(`${name}:\\s*calc\\(([^)]*)\\)`))?.[1] ?? "")?.[0])

  const ribbon = rule(".crate-ribbon")
  const track = rule(".crate-ribbon__track")
  const cardsTop = units(ribbon, "top") + units(track, "top")
  const cardsBottom = cardsTop + units(rule(".crate-opening__stage"), "--ribbon-card-high")

  // The crate stands open with its feet at 540 units of the page: the cards start below, whole and upright, lower than it.
  expect(cardsTop).toBeGreaterThanOrEqual(540)
  // The window is under the won cards, in the upper third, and those stay above it whatever comes.
  expect(units(ribbon, "top")).toBeGreaterThan(220)
  expect(Number(/z-index:\s*(\d+)/.exec(rule(".crate-opening__won"))?.[1])).toBeGreaterThan(
    Number(/z-index:\s*(\d+)/.exec(rule(".crate-opening__stage"))?.[1] ?? 0),
  )
  // The button stands in the middle of the foot of the stage, its 44 units under the last card: the ribbon never passes under it.
  const buttonTop = 720 + units(rule(".crate-opening__action"), "bottom") - 44
  expect(rule(".crate-opening__action")).toMatch(/left:\s*50%/)
  expect(cardsBottom).toBeLessThanOrEqual(buttonTop)
})

test("drives a round on one clock: forward, a little past, then back to where it lands", () => {
  const spin = { from: 0, peak: 57.25, final: 57, duration: WHEEL_TURN_MS }

  expect(ribbonSlide(spin, 0)).toBe(0)
  expect(ribbonSlide(spin, 1)).toBe(57)
  expect(ribbonSlide(spin, 2)).toBe(57)
  // Forward all the way to the overshoot, never a step back before it.
  const forward = Array.from({ length: 82 }, (_, at) => ribbonSlide(spin, at / 100))
  expect(forward.every((steps, at) => at === 0 || steps > (forward[at - 1] as number))).toBe(true)
  expect(ribbonSlide(spin, 0.82)).toBe(57.25)
  // Then back, to the landing.
  expect(ribbonSlide(spin, 0.91)).toBeGreaterThan(57)
  expect(ribbonSlide(spin, 0.91)).toBeLessThan(57.25)
  // A slide for less motion: one step, short.
  expect(WHEEL_SLIDE_MS).toBeLessThan(300)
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
