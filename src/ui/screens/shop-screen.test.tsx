// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import { renderElement } from "@/ui/test-helpers/render-element"
import { ShopScreen } from "@/ui/screens/shop-screen"

const weapons = {
  account: null,
  createPreview: () => ({
    show: () => new Promise<void>(() => {}),
    dispose: () => {},
  }),
  onBuy: async () => "failed" as const,
  onWear: () => {},
  onRefresh: () => {},
}

const character = {
  slots: WARDROBE_SLOTS,
  collections: WARDROBE_COLLECTIONS,
  defaults: DEFAULT_LOOK,
  createPreview: () => new Promise<never>(() => {}),
  account: null,
  owned: new Set<string>(),
  onBuy: async () => "failed" as const,
  onBuyOutfit: async () => "failed" as const,
  onClaimGift: async () => "failed" as const,
  onSeeGifts: () => {},
  onRefresh: () => {},
  saved: {
    look: {},
  },
  onChange: () => {},
}

describe("ShopScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const show = (onBack = () => {}) => {
    rendered = renderElement(<ShopScreen weapons={weapons} character={character} onBack={onBack} />)
    return rendered.container
  }

  const tile = (container: HTMLElement, text: string) =>
    [...container.querySelectorAll(".ui-preview-tile")].find((entry) => entry.textContent!.startsWith(text)) as HTMLButtonElement
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    })

  it("asks which shop to open, from the left edge, the crates being still to come", () => {
    const container = show()
    const tiles = [...container.querySelectorAll(".ui-preview-tile")] as HTMLButtonElement[]

    expect(tiles.map((entry) => entry.querySelector(".ui-preview-tile__title")!.textContent)).toEqual(["Skins d’armes", "Skins personnage", "Caisses"])
    expect(tiles.map((entry) => entry.disabled)).toEqual([false, false, true])
    expect(tiles[2]!.querySelector(".ui-preview-tile__tag")!.textContent).toBe("Bientôt")
  })

  it("opens the skins of the weapons, and goes back one screen per Escape", () => {
    const onBack = vi.fn()
    const container = show(onBack)

    act(() => tile(container, "Skins d’armes").click())
    expect(document.querySelector(".skin-shop__offers")).not.toBeNull()
    expect(document.body.textContent).toContain("Skins d’armes")
    expect(container.querySelector(".shop__sections")).toBeNull()

    press("Escape")
    expect(container.querySelector(".shop__sections")).not.toBeNull()
    expect(onBack).not.toHaveBeenCalled()

    press("Escape")
    expect(onBack).toHaveBeenCalledOnce()
  })

  it("opens the skins of the soldier, complete first", () => {
    const container = show()

    act(() => tile(container, "Skins personnage").click())

    expect(document.querySelector(".outfits")).not.toBeNull()
    expect([...document.querySelectorAll(".outfits__name")].map((name) => name.textContent)).toContain("Chevaliers")
    expect([...document.querySelectorAll("button")].find((button) => button.textContent === "SKINS COMPLETS")!.getAttribute("aria-pressed")).toBe("true")
  })
})
