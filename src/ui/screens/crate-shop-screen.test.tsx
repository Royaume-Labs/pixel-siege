// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { CrateDrop } from "@/game/data/crates"
import { renderElement } from "@/ui/test-helpers/render-element"
import { CrateShopScreen, type CrateShopScreenProps } from "@/ui/screens/crate-shop-screen"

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
})
