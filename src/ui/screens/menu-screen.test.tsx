// @vitest-environment jsdom
import { act, type ComponentProps } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { MenuScreen } from "@/ui/screens/menu-screen"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { RELEASE_READ } from "@/ui/hooks/use-unread-release"
import { GIFT_LATER } from "@/ui/hooks/use-gift-notice"
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"

const stats = { count: 1, health: 1, damage: 1, loot: 1, score: 1 }
const DIFFICULTIES = [
  {
    id: "normal",
    label: "NORMAL",
    weapons: ["PISTOLET"],
    ...stats,
  },
  {
    id: "hard",
    label: "DIFFICILE",
    weapons: ["PISTOLET"],
    ...stats,
  },
]

/** A wardrobe with nothing in it: never opened by these tests. */
const CLOTHES = {
  slots: [],
  collections: [],
  defaults: {},
  createPreview: () => new Promise<never>(() => {}),
  account: null,
  owned: new Set<string>(),
  onBuy: async () => "failed" as const,
  onBuyOutfit: async () => "failed" as const,
  onClaimGift: async () => "failed" as const,
  onSeeGifts: () => {},
  onRefresh: () => {},
}

/** The crates: never bought nor opened by these tests. */
const CRATES = {
  createScene: () => {
    throw new Error("Never shown by these tests")
  },
  buying: false,
  error: "",
  onBuy: async () => null,
  onCollected: () => {},
  onPaid: () => {},
}

describe("MenuScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    window.localStorage.clear()
    window.sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  const render = (props?: Partial<ComponentProps<typeof MenuScreen>>) => {
    rendered = renderElement(
      <MenuScreen
        difficulties={DIFFICULTIES}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        onPlay={() => {}}
        // The wardrobe is never opened by these tests.
        wardrobe={CLOTHES}
        shop={{
          crates: CRATES,
          weapons: {
            account: null,
            createPreview: () => ({
              show: () => new Promise(() => {}),
              dispose: () => {},
            }),
            onBuy: async () => "failed",
            onWear: () => {},
            onRefresh: () => {},
          },
          character: {
            ...CLOTHES,
            saved: {
              look: {},
            },
            onChange: () => {},
          },
        }}
        locker={{
          account: null,
          onWear: () => {},
        }}
        savedWardrobe={{
          look: {},
        }}
        onWardrobeChange={() => {}}
        {...props}
      />,
    )
    return rendered.container
  }

  const shopOf = (currency: "roy" | "test") => ({
    crates: CRATES,
    weapons: {
      account: {
        currency,
        balance: null,
        owned: [],
        equipped: {},
      },
      createPreview: () => ({
        show: () => new Promise<void>(() => {}),
        dispose: () => {},
      }),
      onBuy: async () => "failed" as const,
      onWear: () => {},
      onRefresh: () => {},
    },
    character: {
      ...CLOTHES,
      saved: {
        look: {},
      },
      onChange: () => {},
    },
  })

  const click = (element: Element) => act(() => (element as HTMLElement).click())
  const button = (container: HTMLElement, text: string) => [...container.querySelectorAll("button")].find((element) => element.textContent === text)
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    })

  it("offers the shop for real ROY only", () => {
    expect(render({ shop: shopOf("test") }).textContent).not.toContain("BOUTIQUE")
    rendered!.unmount()
    expect(render({ shop: shopOf("roy") }).textContent).toContain("BOUTIQUE")
  })

  const save = (id: string, wave: number) => ({ id, difficulty: "normal", wave, score: 1200, savedAt: 1 })

  it("offers to start a run when none is under way, and nothing else, without the old texts", () => {
    const container = render()

    expect(container.textContent).not.toContain("Opération Royaume")
    expect(container.textContent).not.toContain("Toute l’interface")
    // No soldier on the home: it is hidden there. The canvas is the class's weapons.
    expect(container.textContent).not.toContain("Votre opérateur")
    expect(container.querySelector(".home-screen__hero")).toBeNull()
    expect(button(container, "DÉMARRER UNE PARTIE")).toBeDefined()
    expect(button(container, "REPRENDRE MA PARTIE")).toBeUndefined()
    expect(button(container, "REPRENDRE")).toBeUndefined()
    // The salons have their small way under the big one.
    expect([...container.querySelectorAll(".home-screen button")].map((entry) => entry.textContent)).toEqual(["DÉMARRER UNE PARTIE", "MULTIJOUEUR"])
  })

  it("offers to take the one run saved up again, and no way to start another", () => {
    const onResumeGame = vi.fn()
    const container = render({
      savedGames: [save("save-1", 3)],
      onResumeGame,
      onDeleteGame: () => {},
    })

    expect(button(container, "REPRENDRE MA PARTIE")).toBeDefined()
    expect(button(container, "DÉMARRER UNE PARTIE")).toBeUndefined()
    expect(button(container, "CHOISIR LA PARTIE À GARDER")).toBeUndefined()

    // No list of saved games any more: the run is taken up from the home.
    click(button(container, "REPRENDRE MA PARTIE")!)
    expect(onResumeGame).toHaveBeenCalledOnce()
    expect(onResumeGame).toHaveBeenCalledWith("save-1")
    expect(container.textContent).not.toContain("MES PARTIES")
    expect(container.querySelector(".home-screen")).not.toBeNull()
  })

  it("asks a player who kept several runs to choose one, and lets them play none until then", () => {
    const onResumeGame = vi.fn()
    const onDeleteGame = vi.fn()
    const container = render({
      savedGames: [
        save("save-1", 3),
        save("save-2", 7),
      ],
      onResumeGame,
      onDeleteGame,
    })
    const row = (wave: number) => [...container.querySelectorAll(".saved-game")].find((element) => element.textContent!.startsWith(`Vague ${wave} ·`))!
    const dialogButton = (text: string) => [...document.querySelectorAll('[role="dialog"] button')].find((element) => element.textContent === text)!

    expect(button(container, "CHOISIR LA PARTIE À GARDER")).toBeDefined()
    expect(button(container, "DÉMARRER UNE PARTIE")).toBeUndefined()
    expect(button(container, "REPRENDRE MA PARTIE")).toBeUndefined()

    click(button(container, "CHOISIR LA PARTIE À GARDER")!)
    expect(row(3)).toBeDefined()
    expect(row(7)).toBeDefined()
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("Les autres parties seront supprimées. Cette action est irréversible.")

    // Escape closes the question, and leaves the page only once it is gone.
    click(row(3).querySelector("button")!)
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("Vague 3 · NORMAL")
    press("Escape")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(row(7)).toBeDefined()
    press("Escape")
    expect(container.querySelector(".home-screen")).not.toBeNull()

    // Nothing goes before the choice is confirmed; then the run kept stays.
    click(button(container, "CHOISIR LA PARTIE À GARDER")!)
    click(row(3).querySelector("button")!)
    click(dialogButton("ANNULER"))
    expect(onDeleteGame).not.toHaveBeenCalled()

    click(row(3).querySelector("button")!)
    click(dialogButton("GARDER"))
    expect(onDeleteGame).toHaveBeenCalledOnce()
    expect(onDeleteGame).toHaveBeenCalledWith("save-2")
    expect(onResumeGame).not.toHaveBeenCalled()
    expect(container.querySelector(".home-screen")).not.toBeNull()
  })

  it("says a release not read yet, and keeps its way lit until it is read", () => {
    window.localStorage.setItem(RELEASE_READ, "0.0.0")
    const container = render()
    const updates = () => container.querySelector('[aria-label^="Mises à jour"]')!

    expect(container.querySelector(".update-prompt")!.textContent).toContain("Nouvelle mise à jour")
    expect(updates().textContent).toContain("[1]")
    expect(updates().className).toContain("top-nav__action--blinking")

    // Put off: quiet until the next visit, but not read.
    click(button(container, "PLUS TARD")!)
    expect(container.querySelector(".update-prompt")).toBeNull()
    expect(updates().className).toContain("top-nav__action--blinking")

    click(updates())
    expect(container.textContent).toContain("MISES À JOUR")
    expect(updates().className).not.toContain("top-nav__action--blinking")
    expect(updates().textContent).not.toContain("[1]")
    expect(window.localStorage.getItem(RELEASE_READ)).not.toBe("0.0.0")

    click(container.querySelector('[aria-label="Accueil"]')!)
    expect(container.querySelector(".update-prompt")).toBeNull()
  })

  it("says a skin given as a wave is, until it is taken or put off", () => {
    const shop = {
      ...shopOf("roy"),
      // The real catalogue: the skin given is one of it.
      character: {
        ...CLOTHES,
        slots: WARDROBE_SLOTS,
        collections: WARDROBE_COLLECTIONS,
        defaults: DEFAULT_LOOK,
        account: {
          currency: "roy" as const,
          balance: 9000,
          owned: [],
          gifts: ["knights:2"],
        },
        saved: {
          look: {},
        },
        onChange: () => {},
      },
    }
    const container = render({ shop })
    const card = () => container.querySelector(".gift-announcement")

    expect(card()!.textContent).toContain("Vous avez reçu un cadeau")
    expect(card()!.textContent).toContain("Chevalier Noir")

    // Put off: quiet for this visit.
    click(button(container, "PLUS TARD")!)
    expect(card()).toBeNull()
    rendered!.unmount()
    rendered = null
    expect(render({ shop }).querySelector(".gift-announcement")).toBeNull()
    expect(window.sessionStorage.getItem(GIFT_LATER)).toBe("knights:2")

    // Another visit: said again, and taking it opens its page in the shop.
    window.sessionStorage.clear()
    rendered!.unmount()
    rendered = null
    const again = render({ shop })
    click(button(again, "RÉCUPÉRER")!)
    expect(again.querySelector(".outfit-page")).not.toBeNull()
    expect(again.textContent).toContain("Chevalier Noir")
    expect(button(again, "ACCEPTER LE CADEAU")).toBeDefined()
  })
})
