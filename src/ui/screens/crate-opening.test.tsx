// @vitest-environment jsdom
import { act, StrictMode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { CrateDrop } from "@/game/data/crates"
import { renderElement } from "@/ui/test-helpers/render-element"
import { CrateOpening, type CrateOpeningProps } from "@/ui/screens/crate-opening"
import { ARC_MS, WHEEL_REST_MS, WHEEL_TURN_MS } from "@/ui/hooks/use-crates"

/** Each test slides the ribbon for seconds of fake time, a frame at a time: long under a machine at work. */
vi.setConfig({ testTimeout: 30_000 })

/** What the server drew: a skin, as its answer says it. */
const SKIN: CrateDrop = { kind: "skin", id: "dragon-royal", rarity: "epic", weapon: "rifle" }
const PIECE: CrateDrop = { kind: "piece", id: "knights_helmet_01", rarity: "epic", weapon: null }

/** A promise the test resolves when it decides the scene moves on. */
const deferred = () => {
  let settle!: () => void
  const promise = new Promise<void>((resolve) => {
    settle = resolve
  })
  return { promise, resolve: settle }
}

/** A scene that lands and opens when told, never by itself. */
const scene = (immediate = false) => {
  const landing = deferred()
  const opening = deferred()
  return {
    settled: vi.fn(() => (immediate ? Promise.resolve() : landing.promise)),
    open: vi.fn(() => (immediate ? Promise.resolve() : opening.promise)),
    bonus: vi.fn(async () => {}),
    cue: vi.fn(),
    dispose: vi.fn(),
    land: landing.resolve,
    opened: opening.resolve,
  }
}

/** Runs `step`, then every promise it starts, inside React: what they set is shown when it returns. */
const play = async (step: () => void) => {
  await act(async () => {
    step()

    for (let turn = 0; turn < 20; turn++) await Promise.resolve()
  })
}

/** Lets the ribbon slide for `ms`, fake timers or not. */
const turn = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

/** One round, then the rest before what follows. */
const ROUND = WHEEL_TURN_MS + WHEEL_REST_MS

describe("CrateOpening", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  const lines = () => [...document.querySelectorAll<HTMLElement>(".crate-opening__won li")]

  /** Shows the opening of a royal crate; the scene is made by `createScene`, the crate one that lands at once unless told. */
  const show = (drops: readonly unknown[], createScene: CrateOpeningProps["createScene"] = vi.fn(() => scene(true))) => {
    const onCollect = vi.fn()
    rendered = renderElement(
      <CrateOpening crate="royal" drops={drops as readonly CrateDrop[]} createScene={createScene} onArc={() => {}} onCollect={onCollect} />,
    )
    return onCollect
  }

  /** The one button of the room, OUVRIR then RÉCUPÉRER, always in the same place. */
  const action = () => document.querySelector<HTMLButtonElement>(".crate-opening__action")!

  it("keeps a card for a drop it cannot name: its id, and never a throw", async () => {
    vi.useFakeTimers()
    show([null, { kind: "skin", id: "nope", rarity: "exclusive", weapon: null }, "mystery"])
    await play(() => {})
    await play(() => action().click())
    await turn(3 * WHEEL_TURN_MS + 2 * (WHEEL_REST_MS + ARC_MS))

    // Three rounds, as the server sent three entries; only the one that is an item gets a line.
    expect(lines()).toHaveLength(1)
    expect(lines()[0]!.textContent).toContain("nope")
    expect(lines()[0]!.textContent).toContain("Skin pour toutes les armes")
    expect(action().disabled).toBe(false)
  })

  it("lets nothing out before RÉCUPÉRER: Escape does nothing and the focus stays in", async () => {
    vi.useFakeTimers()
    const onCollect = show([SKIN, PIECE])
    await play(() => {})
    await play(() => action().click())
    await turn(ROUND)

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    act(() => document.activeElement!.dispatchEvent(escape))
    expect(escape.defaultPrevented).toBe(true)

    act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true })))
    expect(document.querySelector(".crate-opening")!.contains(document.activeElement)).toBe(true)
    expect(action().disabled).toBe(true)
    expect(onCollect).not.toHaveBeenCalled()
  })

  it("shows the drops all the same when the scene cannot be made", async () => {
    vi.useFakeTimers()
    vi.spyOn(console, "error").mockImplementation(() => {})
    show([SKIN], () => {
      throw new Error("No WebGL")
    })

    await play(() => {})
    expect(action().disabled).toBe(false)
    await play(() => action().click())
    await turn(WHEEL_TURN_MS)

    expect(lines()).toHaveLength(1)
    expect(action().disabled).toBe(false)
  })

  it("gives each scene a canvas of its own, React running each effect twice in development, and disposes it when it goes", async () => {
    const first = scene()
    const second = scene()
    const createScene = vi.fn<CrateOpeningProps["createScene"]>().mockReturnValueOnce(first).mockReturnValueOnce(second)
    rendered = renderElement(
      <StrictMode>
        <CrateOpening crate="royal" drops={[SKIN]} createScene={createScene} onCollect={() => {}} />
      </StrictMode>,
    )

    expect(createScene).toHaveBeenCalledTimes(2)
    // The room is asked clear: the page draws behind the crate.
    expect(createScene.mock.calls.every(([, , options]) => options.transparent === true)).toBe(true)
    const [firstCanvas, secondCanvas] = createScene.mock.calls.map(([canvas]) => canvas)
    expect(secondCanvas).not.toBe(firstCanvas)
    // The scene gone took its canvas with it: the next one never draws on a context given back.
    expect(first.dispose).toHaveBeenCalledOnce()
    expect(firstCanvas!.isConnected).toBe(false)
    expect(second.dispose).not.toHaveBeenCalled()
    expect(secondCanvas!.closest(".crate-opening__room")).not.toBeNull()

    await play(second.land)
    expect(action().disabled).toBe(false)

    rendered.unmount()
    rendered = null
    expect(second.dispose).toHaveBeenCalledOnce()
  })
})
