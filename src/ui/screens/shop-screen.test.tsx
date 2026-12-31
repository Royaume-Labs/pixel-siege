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

/** The crates: never bought nor opened by these tests. */
const crates = {
  createScene: () => {
    throw new Error("Never shown by these tests")
  },
  buying: false,
  error: "",
  onBuy: async () => null,
  onCollected: () => {},
  onPaid: () => {},
}

describe("ShopScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("says so where a picture cannot be drawn, and the way in stays", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const noPicture = () => Promise.reject(new Error("No WebGL"))
    rendered = renderElement(<ShopScreen weapons={weapons} character={character} crates={crates} createShowcase={noPicture} onBack={() => {}} />)
    await act(async () => {})

    const sentences = [...rendered.container.querySelectorAll(".preview-missing")].map((entry) => entry.textContent)
    expect(sentences).toEqual(["Aperçu de l’arme indisponible.", "Aperçu de la caisse indisponible."])
    expect(rendered.container.querySelector(".ui-home-tile:disabled")).toBeNull()

    act(() => rendered!.container.querySelectorAll<HTMLButtonElement>(".ui-home-tile")[2]!.click())
    await act(async () => {})

    expect(document.querySelectorAll(".crate-tile")).toHaveLength(3)
    expect(document.querySelectorAll(".crate-tile .preview-missing")).toHaveLength(3)

    // The rest of a tile opens the page of its crate, where the crate is drawn in its turn.
    act(() => document.querySelectorAll<HTMLElement>(".crate-tile")[0]!.click())
    await act(async () => {})
    expect(document.querySelector(".crate-page .wardrobe__note")!.textContent).toBe("Aperçu indisponible.")
    warn.mockRestore()
  })
})
