// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { crateContents, crateValue, CRATES, type CrateDrop } from "@/game/data/crates"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { SKIN_RARITIES, type SkinRarity } from "@/game/data/skins"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WHEEL_TURN_MS } from "@/ui/hooks/use-crates"
import { CrateShopScreen, type CrateShopScreenProps } from "@/ui/screens/crate-shop-screen"

// Its last test opens a crate: the ribbon turns for seconds of fake time, a frame at a time over every card: long under a machine at work.
vi.setConfig({ testTimeout: 30_000 })

/** The rarities of a drop, commonest first. */
const RARITIES = Object.keys(SKIN_RARITIES) as SkinRarity[]

/** What the server drew, as its answer says it. */
const DROPS: readonly CrateDrop[] = [{ kind: "skin", id: "dragon-royal", rarity: "epic", weapon: "rifle" }]

const props = (changes: Partial<CrateShopScreenProps> = {}): CrateShopScreenProps => ({
  selling: true,
  balance: null,
  createScene: () => {
    throw new Error("Never shown by these tests")
  },
  buying: false,
  error: "",
  onBuy: async () => null,
  onRefresh: () => {},
  onCollected: () => {},
  onPaid: () => {},
  onBack: () => {},
  ...changes,
})

const number = (value: number) => new Intl.NumberFormat("fr-FR").format(value)

const percent = (value: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value)}\u00a0%`

describe("CrateShopScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  const show = (changes: Partial<CrateShopScreenProps> = {}) => {
    rendered = renderElement(<CrateShopScreen {...props(changes)} />)
    return rendered.container
  }
  const tiles = () => [...document.querySelectorAll<HTMLElement>(".crate-tile")]
  /** The OUVRIR button: the one that carries the coin. */
  const buy = (within: ParentNode) => [...within.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.querySelector(".roy-icon") !== null)!

  it("sells the three crates side by side, a crate turning on each, its price and its button: no other button on the tile", async () => {
    const model = vi.fn<(path: string) => Promise<void>>(async () => {})
    const createShowcase = vi.fn(async () => ({ model, turn: vi.fn(), dispose: vi.fn() }) as unknown as ModelShowcase)
    const container = show({ createShowcase })
    await act(async () => {})

    expect(tiles().map((tile) => tile.querySelector(".ui-home-tile__title")!.textContent)).toEqual(["Coffre Royaume", "Coffre Noble", "Coffre Royal"])
    expect(tiles().map((tile) => tile.querySelector(".ui-home-tile__description")!.textContent)).toEqual([
      `${number(750)} ROY`,
      `${number(1_500)} ROY`,
      `${number(4_000)} ROY`,
    ])
    expect(tiles().map((tile) => buy(tile).textContent)).toEqual([
      `OUVRIR · ${number(750)} ROY`,
      `OUVRIR · ${number(1_500)} ROY`,
      `OUVRIR · ${number(4_000)} ROY`,
    ])
    // The tile of every home: the picture, the head (title, description), the action last; OUVRIR its only button.
    expect(tiles().every((tile) => tile.classList.contains("ui-home-tile"))).toBe(true)
    expect(tiles().every((tile) => tile.querySelectorAll("button").length === 1)).toBe(true)
    expect(
      tiles().every(
        (tile) => tile.lastElementChild!.className === "ui-home-tile__action" && tile.querySelector(".ui-home-tile__action .ui-button") === buy(tile),
      ),
    ).toBe(true)
    expect(tiles().every((tile) => tile.innerHTML.indexOf("ui-home-tile__stage") < tile.innerHTML.indexOf("ui-home-tile__head"))).toBe(true)
    expect(container.textContent).not.toContain("CONTENUS")
    expect(model.mock.calls.map(([path]) => path)).toEqual(["loot/chest-kingdom", "loot/chest-noble", "loot/chest-royal"])
    expect(container.textContent).not.toContain("Choisir")
  })

  it("says so where a crate cannot be drawn, and why a button cannot be pressed", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    show({
      balance: 100,
      createShowcase: () => Promise.reject(new Error("No WebGL")),
    })
    await act(async () => {})

    expect(tiles()[0]!.querySelector(".preview-missing")!.textContent).toBe("Aperçu de la caisse indisponible.")
    // A hundred ROY is short for every crate: the three say so, and keep their price in their tip.
    expect(tiles().map((tile) => buy(tile).textContent)).toEqual(["Pas assez de ROY", "Pas assez de ROY", "Pas assez de ROY"])
    expect(tiles().map((tile) => buy(tile).disabled)).toEqual([true, true, true])
    expect(buy(tiles()[1]!).getAttribute("title")).toBe(`OUVRIR · ${number(1_500)} ROY`)
  })

  it("opens the page of a crate from the rest of its tile, not from OUVRIR: the card with the counts by rarity, the crate on the stage, nothing else", async () => {
    const onBack = vi.fn()
    const onBuy = vi.fn(async () => null)
    const model = vi.fn<(path: string) => Promise<void>>(async () => {})
    const crate = CRATES[2]!
    const rows = crateContents(crate.id)
    // A universal skin is listed once by weapon of the contents: one item all the same.
    const held = (of: (row: (typeof rows)[number]) => boolean) =>
      new Set(rows.filter(of).flatMap((row) => row.items.map((item) => `${row.kind}:${item.id}`))).size
    const worth = crateValue(crate.id)
    show({
      onBack,
      onBuy,
      createShowcase: async () => ({ model, turn: vi.fn(), dispose: vi.fn() }) as unknown as ModelShowcase,
    })

    act(() => tiles()[2]!.click())
    await act(async () => {})

    expect(onBuy).not.toHaveBeenCalled()
    expect(document.querySelector(".ui-dialog")).toBeNull()
    const page = document.querySelector<HTMLElement>(".crate-page")!
    expect(page.querySelector(".crate-page__name")!.textContent).toBe("Coffre Royal")
    const card = page.querySelector(".crate-page__card")!
    expect(card.textContent).toContain(`Caisse · ${number(4_000)} ROY`)
    expect(card.textContent).toContain("Un objet sûr, un deuxième et un troisième par chance.")

    // A line a rarity: its share and how many items it holds; then the chances of a second and a third object.
    expect([...card.querySelectorAll(".crate-page__odds li")].map((line) => line.textContent)).toEqual([
      ...RARITIES.map(
        (rarity) =>
          `${SKIN_RARITIES[rarity].name} · ${percent(rows.filter((row) => row.rarity === rarity).reduce((sum, row) => sum + row.chance, 0))} · ${number(held((row) => row.rarity === rarity))} objets`,
      ),
      `Un second objet : ${percent(crate.bonus.second * 100)} · Un troisième : ${percent(crate.bonus.third * 100)}`,
    ])
    expect([...card.querySelectorAll(".crate-contents__worth p")].map((line) => line.textContent)).toEqual([
      `Valeur moyenne : ${number(worth.average)} ROY`,
      `Meilleur objet : ${number(worth.best)} ROY`,
      `Objet le plus modeste : ${number(worth.worst)} ROY`,
    ])
    expect(model).toHaveBeenCalledWith("loot/chest-royal")
    expect(page.textContent).not.toContain("Fermer")

    // Nothing else on the page: no list of the items, only the card and the stage.
    expect(page.children).toHaveLength(2)
    expect(page.querySelectorAll(".ui-card, .crate-page__thumb, .crate-page__item").length).toBe(0)
    expect(page.querySelector(".crate-page__card")!.querySelectorAll("li").length).toBe(RARITIES.length + 1)
  })

  it("asks from the page before it pays, then opens only what the server drew, and has the ROY of the bar read again once paid", async () => {
    const onBuy = vi.fn(async () => DROPS)
    const onRefresh = vi.fn()
    const onPaid = vi.fn()
    show({ onBuy, onRefresh, onPaid })
    expect(onRefresh).toHaveBeenCalledOnce()
    expect(onPaid).not.toHaveBeenCalled()

    act(() => tiles()[2]!.click())
    act(() => buy(document.querySelector(".crate-page")!).click())
    expect(onBuy).not.toHaveBeenCalled()
    expect(document.querySelector(".ui-dialog")!.textContent).toContain(`Coffre Royal : ${number(4_000)} ROY`)

    await act(async () => {
      ;[...document.querySelectorAll<HTMLButtonElement>(".ui-dialog button")].find((entry) => entry.textContent === "OUVRIR")!.click()
    })

    expect(onBuy).toHaveBeenCalledExactlyOnceWith("royal")
    expect(document.querySelector(".crate-opening")).not.toBeNull()
    expect(onRefresh).toHaveBeenCalledTimes(2)
    expect(onPaid).toHaveBeenCalledOnce()
  })

  it("asks from the tile before it pays, and opens nothing when the server refuses, nor has the ROY read again", async () => {
    const onBuy = vi.fn(async () => null)
    const onRefresh = vi.fn()
    const onPaid = vi.fn()
    const container = show({ onBuy, onRefresh, onPaid, error: "La boutique ne répond pas. Réessayez dans un instant." })

    expect(container.querySelector('[role="status"]')!.textContent).toBe("La boutique ne répond pas. Réessayez dans un instant.")
    expect(onRefresh).toHaveBeenCalledOnce()

    act(() => buy(tiles()[0]!).click())
    expect(onBuy).not.toHaveBeenCalled()
    expect(document.querySelector(".ui-dialog")!.textContent).toContain(`Coffre Royaume : ${number(750)} ROY`)

    await act(async () => {
      ;[...document.querySelectorAll<HTMLButtonElement>(".ui-dialog button")].find((entry) => entry.textContent === "OUVRIR")!.click()
    })

    expect(onBuy).toHaveBeenCalledExactlyOnceWith("kingdom")
    expect(document.querySelector(".crate-opening")).toBeNull()
    expect(onPaid).not.toHaveBeenCalled()
  })

  it("keeps the three crates still, and turns only the one under the pointer, until it leaves: as the home of the shop does", async () => {
    vi.useFakeTimers()
    const turns: ReturnType<typeof vi.fn>[] = []
    const createShowcase = vi.fn(async () => {
      const turn = vi.fn()
      turns.push(turn)
      return { model: vi.fn(), turn, dispose: vi.fn() } as unknown as ModelShowcase
    })
    show({ createShowcase })
    await act(async () => {})
    await act(async () => vi.advanceTimersByTimeAsync(300))
    expect(turns).toHaveLength(3)
    expect(turns.every((turn) => turn.mock.calls.length === 0)).toBe(true)

    const tile = tiles()[1]!
    act(() => tile.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })))
    await act(async () => vi.advanceTimersByTimeAsync(200))
    expect(turns[1]!.mock.calls.length).toBeGreaterThan(0)
    expect(turns[1]!.mock.calls.every(([angle]) => angle > 0)).toBe(true)
    expect(turns[0]!.mock.calls.length + turns[2]!.mock.calls.length).toBe(0)

    act(() => tile.dispatchEvent(new PointerEvent("pointerout", { bubbles: true })))
    const before = turns[1]!.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(200))
    // The crate comes back the other way, and nothing turns any more.
    expect(turns[1]!.mock.calls.slice(before).every(([angle]) => angle < 0)).toBe(true)
    expect(turns[0]!.mock.calls.length + turns[2]!.mock.calls.length).toBe(0)
  })

  it("goes back from the page to the three crates, then out of the shop", () => {
    const onBack = vi.fn()
    show({ onBack })

    act(() => tiles()[0]!.click())
    expect(document.querySelector(".crate-page")).not.toBeNull()
    act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))
    expect(document.querySelector(".crate-page")).toBeNull()
    expect(tiles()).toHaveLength(3)
    expect(onBack).not.toHaveBeenCalled()
  })

  it("opens the page of a crate by Enter on its tile, and never from OUVRIR", () => {
    show()

    act(() => tiles()[2]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })))
    expect(document.querySelector(".crate-page__name")!.textContent).toBe("Coffre Royal")
    expect(document.querySelector(".ui-dialog")).toBeNull()
  })

  it("closes the question before the room opens, sells nothing while one opens, and sells again once it is closed", async () => {
    vi.useFakeTimers()
    const onBuy = vi.fn(async () => DROPS)
    const onCollected = vi.fn()
    const scene = {
      settled: async () => {},
      open: async () => {},
      bonus: async () => {},
      dispose: () => {},
    }
    show({
      onBuy,
      onCollected,
      createScene: () => scene,
    })

    act(() => buy(tiles()[0]!).click())
    await act(async () => {})
    expect(document.querySelector(".ui-dialog")).not.toBeNull()
    // Escape answers the question the safe way: nothing is bought.
    act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))
    await act(async () => {})
    expect(document.querySelector(".ui-dialog")).toBeNull()
    expect(onBuy).not.toHaveBeenCalled()

    act(() => buy(tiles()[0]!).click())
    await act(async () => {})
    await act(async () => {
      ;[...document.querySelectorAll<HTMLButtonElement>(".ui-dialog button")].find((entry) => entry.textContent === "OUVRIR")!.click()
    })

    // The question is gone from the first moment of the room, and no button sells meanwhile.
    expect(onBuy).toHaveBeenCalledOnce()
    expect(document.querySelector(".ui-dialog")).toBeNull()
    expect(document.querySelector(".crate-opening")).not.toBeNull()
    expect(tiles().map((tile) => buy(tile).disabled)).toEqual([true, true, true])
    act(() => tiles()[1]!.click())
    expect(buy(document.querySelector(".crate-page")!).disabled).toBe(true)
    act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))
    expect(document.querySelector(".crate-opening")).not.toBeNull()

    await act(async () => vi.advanceTimersByTimeAsync(WHEEL_TURN_MS))
    act(() => document.querySelector<HTMLButtonElement>(".crate-opening__action")!.click())
    await act(async () => vi.advanceTimersByTimeAsync(WHEEL_TURN_MS))
    const collect = document.querySelector<HTMLButtonElement>(".crate-opening__action")!
    expect(collect.textContent).toBe("RÉCUPÉRER")
    expect(collect.disabled).toBe(false)
    act(() => collect.click())
    await act(async () => vi.advanceTimersByTimeAsync(300))

    expect(document.querySelector(".crate-opening")).toBeNull()
    expect(document.querySelector(".ui-dialog")).toBeNull()
    expect(buy(document.querySelector(".crate-page")!).disabled).toBe(false)
    expect(onBuy).toHaveBeenCalledOnce()
    // The hook is told the opening is over: a crate may be bought again.
    expect(onCollected).toHaveBeenCalledOnce()
  })
})
