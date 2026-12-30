// @vitest-environment jsdom
import { act, StrictMode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { crateContents, type CrateDrop } from "@/game/data/crates"
import { skinFile } from "@/game/data/skins"
import { BODY_PICTURE, piecePicture } from "@/game/data/wardrobe-pictures"
import { renderElement } from "@/ui/test-helpers/render-element"
import { CrateOpening, type CrateOpeningProps } from "@/ui/screens/crate-opening"
import { ARC_MS, ribbonShift, ribbonSlot, WHEEL_REST_MS, WHEEL_TURN_MS } from "@/ui/hooks/use-crates"

/** Each test slides the ribbon for seconds of fake time, a frame at a time: long under a machine at work. */
vi.setConfig({ testTimeout: 30_000 })

/** What the server drew: a skin, a piece, a boost and a finish, as its answer says them. */
const SKIN: CrateDrop = { kind: "skin", id: "dragon-royal", rarity: "epic", weapon: "rifle" }
const PIECE: CrateDrop = { kind: "piece", id: "knights_helmet_01", rarity: "epic", weapon: null }
const BOOST: CrateDrop = { kind: "boost", id: "xp-60", rarity: "rare", weapon: null }
const FINISH: CrateDrop = { kind: "finish", id: "blood", rarity: "rare", weapon: null }

/** A promise the test resolves when it decides the scene moves on. */
const deferred = () => {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

/** A scene that lands and opens when told, never by itself, and strikes the crate when asked. */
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
  const cards = () => [...document.querySelectorAll<HTMLElement>(".crate-ribbon .crate-item")]
  const won = () => cards().filter((tile) => tile.classList.contains("crate-item--won"))

  /** Shows the opening of a royal crate; the scene is made by `createScene`, the crate one that lands at once unless told. */
  const show = (drops: readonly unknown[], createScene: CrateOpeningProps["createScene"] = vi.fn(() => scene(true))) => {
    const onCollect = vi.fn()
    const onArc = vi.fn()
    rendered = renderElement(<CrateOpening crate="royal" drops={drops as readonly CrateDrop[]} createScene={createScene} onArc={onArc} onCollect={onCollect} />)
    return { onCollect, onArc }
  }

  /** The one button of the room, OUVRIR then RÉCUPÉRER, always in the same place. */
  const action = () => document.querySelector<HTMLButtonElement>(".crate-opening__action")!
  const buttons = () => document.querySelectorAll(".crate-opening button")

  it("keeps a click on OUVRIR made while the crate still falls: the opening is asked at once, and comes as the crate lands", async () => {
    vi.useFakeTimers()
    const room = scene()
    show(
      [SKIN],
      vi.fn(() => room),
    )

    expect(action().textContent).toBe("OUVRIR")
    expect(action().disabled).toBe(false)
    expect(lines()).toHaveLength(0)
    // The ribbon stands ready but unseen until the crate is open: a travel of cards for each drop the server drew, and the shown ones aside.
    expect(cards().length).toBeGreaterThan(ribbonSlot(1))
    expect(document.querySelector(".crate-opening")!.classList.contains("crate-opening--sliding")).toBe(false)

    // Pressed before the landing: the scene is asked, the button becomes RÉCUPÉRER, and stays so once the crate stands.
    await play(() => action().click())
    expect(room.open).toHaveBeenCalledOnce()
    expect(action().textContent).toBe("RÉCUPÉRER")
    expect(action().disabled).toBe(true)

    await play(room.land)
    expect(action().textContent).toBe("RÉCUPÉRER")
    // A second press while it opens asks nothing more.
    await play(() => action().click())
    expect(room.open).toHaveBeenCalledOnce()

    await play(room.opened)
    await turn(WHEEL_TURN_MS)
    expect(action().disabled).toBe(false)
    expect(lines()).toHaveLength(1)
    expect(document.querySelector(".crate-opening")!.getAttribute("aria-label")).toBe("Ouverture du coffre royal")
  })

  it("waits for the landing with OUVRIR ready, and shows nothing of the drops", async () => {
    const room = scene()
    show(
      [SKIN],
      vi.fn(() => room),
    )

    await play(room.land)

    expect(action().textContent).toBe("OUVRIR")
    expect(action().disabled).toBe(false)
    expect(document.activeElement).toBe(action())
    expect(room.open).not.toHaveBeenCalled()
  })

  it("turns one round for one drop: the button becomes RÉCUPÉRER, disabled, in the same place, then lets it be taken: no arc", async () => {
    vi.useFakeTimers()
    const room = scene(true)
    const { onCollect } = show(
      [SKIN],
      vi.fn(() => room),
    )
    await play(() => {})
    await play(() => {})
    await play(() => action().click())

    // Nothing over the room while the lid turns, and nothing won before the ribbon stops.
    expect(buttons()).toHaveLength(1)
    expect(action().textContent).toBe("RÉCUPÉRER")
    expect(action().disabled).toBe(true)
    expect(lines()).toHaveLength(0)
    expect(won()).toHaveLength(0)
    expect(room.bonus).not.toHaveBeenCalled()

    await turn(WHEEL_TURN_MS)

    expect(action().textContent).toBe("RÉCUPÉRER")
    expect(action().disabled).toBe(false)
    expect(document.activeElement).toBe(action())
    expect(lines()).toHaveLength(1)
    expect(lines()[0]!.textContent).toContain("Dragon Royal")
    expect(lines()[0]!.textContent).toContain("Skin de M4A1")
    expect(lines()[0]!.querySelector("img")!.getAttribute("src")).toBe(skinFile("rifle", "dragon-royal", "-icon"))
    // The card of a skin is the card of the skins shop: the weapon whole in the upper half.
    expect(lines()[0]!.querySelector(".outfit--skin img.outfit__picture--icon")).not.toBeNull()
    expect(won()).toHaveLength(1)
    expect(room.bonus).not.toHaveBeenCalled()

    act(() => action().click())
    await turn(300)
    expect(onCollect).toHaveBeenCalledWith([SKIN])
  })

  it("lights the slit of the crate that waits while OUVRIR is hovered, held or keyed, and off as it leaves, is released or the key let go", async () => {
    const room = scene(true)
    show(
      [SKIN],
      vi.fn(() => room),
    )
    await play(() => {})
    await play(() => {})

    const button = action()
    act(() => button.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(true)
    act(() => button.dispatchEvent(new PointerEvent("pointerout", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(false)

    act(() => button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(true)
    act(() => button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(false)
    act(() => button.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(false)

    act(() => button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(true)
    act(() => button.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(false)
    act(() => button.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(true)
    act(() => button.dispatchEvent(new KeyboardEvent("keyup", { key: " ", bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(false)
    // A key held repeats: the cue is not asked again, nor let go.
    act(() => button.dispatchEvent(new KeyboardEvent("keydown", { key: " ", repeat: true, bubbles: true })))
    expect(room.cue.mock.calls.length).toBe(9)

    // The pointer over the crate itself asks nothing: the slit follows the button alone.
    const canvas = document.querySelector<HTMLCanvasElement>(".crate-opening__room canvas")!
    act(() => canvas.dispatchEvent(new PointerEvent("pointermove", { clientX: 640, clientY: 400, bubbles: true })))
    act(() => canvas.dispatchEvent(new PointerEvent("pointerdown", { clientX: 640, clientY: 400, bubbles: true })))
    expect(room.cue.mock.calls.length).toBe(9)
    expect(room.open).not.toHaveBeenCalled()
  })

  it("lets the glow go as the press is released, and starts the ribbon only once the crate shook and opened", async () => {
    vi.useFakeTimers()
    const room = scene()
    show(
      [SKIN],
      vi.fn(() => room),
    )
    await play(room.land)

    act(() => action().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })))
    expect(room.cue).toHaveBeenLastCalledWith(true)
    await play(() => action().click())
    expect(room.cue).toHaveBeenLastCalledWith(false)
    expect(room.open).toHaveBeenCalledOnce()

    // The crate shakes and opens: the ribbon stands still, and nothing is won, until it is open.
    await turn(6000)
    expect(document.querySelector<HTMLElement>(".crate-ribbon__track")!.style.transform).toBe("")
    expect(lines()).toHaveLength(0)
    expect(room.bonus).not.toHaveBeenCalled()

    await play(room.opened)
    await turn(WHEEL_TURN_MS)
    expect(lines()).toHaveLength(1)
    expect(won()).toHaveLength(1)
  })

  it("turns two rounds with an arc between, and three: never an arc after the last", async () => {
    vi.useFakeTimers()
    const room = scene(true)
    const { onArc } = show(
      [SKIN, PIECE, BOOST],
      vi.fn(() => room),
    )
    await play(() => {})
    await play(() => action().click())

    await turn(WHEEL_TURN_MS)
    expect(lines()).toHaveLength(1)
    expect(action().disabled).toBe(true)
    expect(room.bonus).not.toHaveBeenCalled()

    await turn(WHEEL_REST_MS)
    expect(document.querySelector(".crate-opening")!.classList.contains("crate-opening--arc")).toBe(true)
    expect(room.bonus).toHaveBeenCalledTimes(1)
    expect(onArc).toHaveBeenCalledTimes(1)

    await turn(ARC_MS + WHEEL_TURN_MS)
    expect(lines()).toHaveLength(2)
    expect(room.bonus).toHaveBeenCalledTimes(1)

    await turn(WHEEL_REST_MS + ARC_MS + WHEEL_TURN_MS)
    expect(lines()).toHaveLength(3)
    expect(lines().map((line) => line.textContent)).toEqual([
      expect.stringContaining("Dragon Royal"),
      expect.stringContaining("Heaume du Royaume"),
      expect.stringContaining("BOOST XP 1 H"),
    ])
    expect(won()).toHaveLength(3)
    expect(action().disabled).toBe(false)
    expect(room.bonus).toHaveBeenCalledTimes(2)
  })

  it("shows a picture for every kind won: a skin its icon, a finish its picture, a boost its parchment, a piece in layers over the bare soldier", async () => {
    vi.useFakeTimers()
    show([BOOST, FINISH, PIECE])
    await play(() => {})
    await play(() => action().click())
    await turn(3 * WHEEL_TURN_MS + 2 * (WHEEL_REST_MS + ARC_MS))

    const [boost, finish, piece] = lines()
    const srcs = (within: Element) => [...within.querySelectorAll("img")].map((img) => img.getAttribute("src"))

    // On the won cards, and on the cards of the ribbon: the same pictures, whole in their frames.
    expect(srcs(boost!)).toEqual(["/assets/pictures/boosts/xp-60.png"])
    expect(srcs(finish!)).toEqual(["/assets/pictures/finishes/blood.png"])
    expect(boost!.querySelector("img")!.classList.contains("outfit__picture--icon")).toBe(true)
    expect(finish!.querySelector("img")!.classList.contains("outfit__picture--icon")).toBe(true)
    // A piece: the vestiaire's layers, the body under, the piece over, nothing else.
    expect(piece!.querySelector(".ui-layers.outfit__picture--icon")).not.toBeNull()
    expect(srcs(piece!)).toEqual([BODY_PICTURE, piecePicture("knights_helmet_01")])

    const frame = (item: string) => document.querySelector(`.crate-item[data-item="${item}"] .crate-item__frame`)!
    expect(srcs(frame("boost:xp-60"))).toEqual(["/assets/pictures/boosts/xp-60.png"])
    expect(srcs(frame("finish:blood"))).toEqual(["/assets/pictures/finishes/blood.png"])
    expect(srcs(frame("piece:knights_helmet_01"))).toEqual([BODY_PICTURE, piecePicture("knights_helmet_01")])
    expect(piece!.textContent).toContain("Heaume du Royaume")
    expect(lines().every((line) => line.querySelector(".outfit") !== null)).toBe(true)
  })

  it("fills the ribbon with cards the crate can give and never gives: none of them a drop of the server, none twice, none of another crate", async () => {
    vi.useFakeTimers()
    show(
      [SKIN, PIECE, BOOST],
      vi.fn(() => scene(true)),
    )
    await play(() => {})

    const items = cards().map((tile) => tile.dataset.item!)

    const drops = ["skin:dragon-royal", "piece:knights_helmet_01", "boost:xp-60"]
    const held = new Set(crateContents("royal").flatMap(({ kind, items }) => items.map(({ id }) => `${kind}:${id}`)))

    // A card a drop, once only, and no decoy is one of them; every decoy is an item of this crate.
    expect(items.length).toBeGreaterThan(ribbonSlot(2))
    expect(new Set(items).size).toBe(items.length)
    expect(items.filter((item) => drops.includes(item!)).sort()).toEqual([...drops].sort())
    expect(items.filter((item) => !drops.includes(item!)).every((item) => held.has(item))).toBe(true)

    // The decoys differ from one another in kind too: a skin, a piece, a boost and a finish all pass.
    expect(new Set(items.map((item) => item.split(":")[0]))).toEqual(new Set(["skin", "piece", "boost", "finish"]))
  })

  it("keeps the cards at their places along the travel: the strip alone slides, and none of them turns, tilts nor scales", async () => {
    vi.useFakeTimers()
    show([SKIN])
    await play(() => {})
    await play(() => action().click())

    const strip = document.querySelector<HTMLElement>(".crate-ribbon__track")!
    const before = cards().map((tile) => tile.dataset.slot)

    await turn(WHEEL_TURN_MS / 2)
    expect(strip.style.transform).not.toBe(ribbonShift(0))
    expect(cards().map((tile) => tile.dataset.slot)).toEqual(before)
    expect(cards().every((tile) => !tile.style.transform && !tile.getAttribute("style")?.includes("transform"))).toBe(true)
    expect(new Set(before).size).toBe(before.length)
  })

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
    expect(cards().length).toBeGreaterThan(ribbonSlot(1))
    expect(action().disabled).toBe(false)
  })

  it("gives each card a place of its own on the ribbon, and names in full, smaller when long", async () => {
    vi.useFakeTimers()
    show([SKIN, PIECE])
    await play(() => {})

    expect(cards().length).toBeGreaterThan(ribbonSlot(1))
    expect(new Set(cards().map((tile) => tile.dataset.slot)).size).toBe(cards().length)
    expect(cards().every((tile) => tile.querySelector(".crate-item__name")!.textContent!.length > 0)).toBe(true)
    const long = cards().find((tile) => tile.querySelector(".crate-item__name")!.textContent!.length > 16)
    expect(long?.querySelector(".crate-item__name")!.classList.contains("crate-item__name--long")).toBe(true)
  })

  it("stops the server's card alone under the marker, centred in the strip, inside the window that cuts the ribbon at the stage's edges", async () => {
    vi.useFakeTimers()
    show([SKIN, PIECE])
    await play(() => {})

    const strip = document.querySelector<HTMLElement>(".crate-ribbon__track")!
    const window_ = strip.parentElement!
    expect(window_.classList.contains("crate-ribbon")).toBe(true)

    await play(() => action().click())
    await turn(WHEEL_TURN_MS)

    // Slid by the first drop's place: that card, and that one alone, is lit under the marker.
    expect(strip.style.transform).toBe(ribbonShift(ribbonSlot(0)))
    expect(won()).toHaveLength(1)
    expect(won()[0]!.dataset.slot).toBe(String(ribbonSlot(0)))
    expect(lines()[0]!.textContent).toContain("Dragon Royal")

    await turn(WHEEL_REST_MS + ARC_MS + WHEEL_TURN_MS)

    // Then by the second's, a travel further: both lit, the last one under the marker.
    expect(strip.style.transform).toBe(ribbonShift(ribbonSlot(1)))
    expect(won().map((tile) => tile.dataset.slot)).toEqual([
      String(ribbonSlot(0)),
      String(ribbonSlot(1)),
    ])
  })

  it("lets nothing out before RÉCUPÉRER: Escape does nothing and the focus stays in", async () => {
    vi.useFakeTimers()
    const { onCollect } = show([SKIN, PIECE])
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
