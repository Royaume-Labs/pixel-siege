// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import { renderElement } from "@/ui/test-helpers/render-element"
import type { ModelShowcase } from "@/game/render/model-showcase"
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

  const show = (onBack = () => {}) => {
    rendered = renderElement(<ShopScreen weapons={weapons} character={character} crates={crates} onBack={onBack} />)
    return rendered.container
  }

  const tile = (container: HTMLElement, text: string) =>
    [...container.querySelectorAll(".ui-home-tile")].find((entry) => entry.textContent!.startsWith(text)) as HTMLButtonElement
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    })

  it("asks which shop to open, from the left edge: the skins, the soldier and the crates, a line each", () => {
    const container = show()
    const tiles = [...container.querySelectorAll(".ui-home-tile")] as HTMLButtonElement[]
    const subtitles = tiles.map((entry) => entry.querySelector(".ui-home-tile__description")!.textContent!)

    expect(tiles.map((entry) => entry.querySelector(".ui-home-tile__title")!.textContent)).toEqual(["Skins d’armes", "Skins personnage", "Caisses"])
    expect(subtitles).toEqual([
      "Un skin pour une arme, ou pour toutes à la fois.",
      expect.stringMatching(/^Skins complets : jusqu’à \d+\u00a0% de moins\.$/),
      "Trois coffres à ouvrir, des skins et des boosts.",
    ])
    // As long as the others: one line each.
    expect(subtitles[2]!.length).toBeLessThanOrEqual(subtitles[0]!.length)
    expect(tiles.map((entry) => entry.disabled)).toEqual([false, false, false])
    expect(container.querySelector(".ui-home-tile__tag")).toBeNull()
  })

  it("opens the skins of the weapons, and goes back one screen per Escape", () => {
    const onBack = vi.fn()
    const container = show(onBack)

    act(() => tile(container, "Skins d’armes").click())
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

    expect(document.querySelector(".outfits__grid .outfit")).not.toBeNull()
    expect(document.body.textContent).not.toContain("PIÈCES SÉPARÉES")
  })

  it("opens the crates: three sold side by side, each turning on its tile", () => {
    const container = show()

    act(() => tile(container, "Caisses").click())
    expect(document.querySelectorAll(".crate-tile")).toHaveLength(3)
    expect(document.querySelectorAll(".crate-tile canvas")).toHaveLength(3)
    expect(container.querySelector(".ui-home-tile:not(.crate-tile)")).toBeNull()
  })

  it("shows the noble crate on the way in, and the list opens on it: the eye follows", async () => {
    const shown: string[] = []
    const createShowcase = async () =>
      ({
        model: (path: string) => void shown.push(path),
        weapon: async () => {},
        turn: () => {},
        dispose: () => {},
      }) as unknown as ModelShowcase
    rendered = renderElement(<ShopScreen weapons={weapons} character={character} crates={crates} createShowcase={createShowcase} onBack={() => {}} />)
    await act(async () => {})

    expect(shown).toContain("loot/chest-noble")
    expect(shown).not.toContain("loot/chest-royal")

    act(() => tile(rendered!.container, "Caisses").click())
    expect(document.activeElement!.closest(".crate-tile")!.getAttribute("data-crate")).toBe("noble")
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
