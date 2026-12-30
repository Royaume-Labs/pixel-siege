// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { SkinAccount } from "@/shared/types/skins"
import type { AttachmentPurchase, ProfileAnswer } from "@/ui/hooks/use-profile"
import { LockerArmoury, type LockerArmouryProps } from "@/ui/screens/locker-armoury"
import { renderElement } from "@/ui/test-helpers/render-element"

/**
 * The MP5 redone with six parts and the attachments a submachine gun takes on nine mounts, as the tool writes
 * the catalogue; no other weapon is. A comb and a buttplate go on rifles and snipers, a trigger job on pressed weapons: none here.
 */
vi.mock("@/game/data/attachment-models.json", () => ({
  default: {
    palette: { steel: "#393b47" },
    weapons: {
      mp5: {
        parts: {
          muzzle: {
            at: [0, 0.134, -0.51],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "muzzle",
          },
          barrel: {
            at: [0, 0.13, -0.5],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "barrel",
          },
          magazine: {
            at: [0, 0.169, 0.041],
            turn: [0, 0, 0, 1],
            on: "mag",
            mount: "magazine",
          },
          grip: {
            at: [0, 0, 0.1],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "rear-grip",
          },
          stock: {
            at: [0, 0.09, 0.125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "stock",
          },
          trigger: {
            at: [0, 0, 0],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "fire",
          },
        },
        attachments: {
          "red-dot-sight": {
            at: [0, 0.1875, 0.019],
            on: "weapon",
            hides: [],
          },
          "scope-x2": {
            at: [0, 0.1875, 0.019],
            on: "weapon",
            hides: [],
          },
          suppressor: {
            at: [0, 0.1375, -0.7],
            on: "weapon",
            hides: ["muzzle"],
          },
          "muzzle-brake": {
            at: [0, 0.1375, -0.6],
            on: "weapon",
            hides: ["muzzle"],
          },
          compensator: {
            at: [0, 0.1375, -0.55],
            on: "weapon",
            hides: ["muzzle"],
          },
          "short-barrel": {
            at: [0, 0.13, -0.5],
            on: "weapon",
            hides: ["barrel"],
          },
          "vertical-grip": {
            at: [0, 0.05, -0.34],
            on: "weapon",
            hides: [],
          },
          "extended-magazine": {
            at: [0, 0.169, 0.041],
            turn: [0, 0, 0, 1],
            on: "mag",
            hides: ["magazine"],
          },
          "drum-magazine": {
            at: [0, 0.169, 0.041],
            turn: [0, 0, 0, 1],
            on: "mag",
            hides: ["magazine"],
          },
          "ergonomic-grip": {
            at: [0, 0, 0.1],
            on: "weapon",
            hides: ["grip"],
          },
          "folding-stock": {
            at: [0, 0.09, 0.125],
            on: "weapon",
            hides: ["stock"],
          },
          laser: {
            at: [-0.07, 0.14, -0.34],
            on: "weapon",
            hides: [],
          },
          "tactical-light": {
            at: [-0.07, 0.14, -0.34],
            on: "weapon",
            hides: [],
          },
          "burst-selector": {
            at: [0, 0, 0],
            on: "weapon",
            hides: ["trigger"],
          },
          "match-trigger": {
            at: [0, 0, 0],
            on: "weapon",
            hides: ["trigger"],
          },
        },
      },
    },
  },
}))

const account: SkinAccount = {
  currency: "roy",
  balance: 5000,
  owned: [],
  equipped: {},
}

/** The mounts of the MP5 in the order of the owner's list, and the one that holds the compensator in the pages below. */
const MOUNTS = ["OPTIQUE", "BOUCHE", "CANON", "SOUS-CANON", "CHARGEUR", "POIGNÉE ARRIÈRE", "CROSSE", "LASER", "MODS DE TIR"]

const settle = () => act(async () => {})

const escape = () => act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))

const choices = () => [...document.querySelectorAll<HTMLButtonElement>(".attachment-choice")]

const names = () => choices().map((choice) => choice.querySelector(".attachment-choice__name")!.textContent)

const state = (choice: Element) => choice.querySelector(".attachment-choice__state")!.textContent

const locked = () => choices().map((choice) => choice.getAttribute("data-locked"))

/** The choice of the list by its name: a mount or an attachment. */
const choice = (name: string) => choices().find((entry) => entry.querySelector(".attachment-choice__name")!.textContent === name)!

const over = (element: Element, type: "pointerover" | "pointerout") =>
  act(() => element.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })))

const click = (element: Element) => act(() => (element as HTMLElement).click())

const button = (label: string) => [...document.querySelectorAll("button")].find((entry) => entry.textContent!.trim() === label)!

const tab = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((element) => element.textContent === label)!

const title = () => document.querySelector(".ui-heading__title")!.textContent

const card = () => document.querySelector(".attachment-card")!

const note = () => document.querySelector(".attachment-actions [role='status']")!.textContent

describe("the tab of the attachments of a weapon", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  /** The page of a weapon with a showcase that is asked what it shows and where it zooms. */
  const page = async (extra: Partial<
    Omit<LockerArmouryProps, "onWear" | "onBack" | "createShowcase" | "onMountAttachment">
  > = {}, weapon: LockerArmouryProps["weapon"] = {
    id: "smg",
    rarity: 0,
    tunes: { damage: 1 },
  }) => {
    const shown = vi.fn(async (_id: string, _skin?: string, _mounted?: Record<string, string>) => {})
    const focus = vi.fn()
    const zoomMuzzle = vi.fn()
    const onMount = vi.fn(async (): Promise<ProfileAnswer> => null)
    const onBack = vi.fn()
    const createShowcase = vi.fn(async () => ({
      weapon: shown,
      weapons: async () => {},
      model: async () => {},
      attachment: async () => {},
      turn: () => {},
      pose: () => {},
      rest: () => {},
      shoot: () => {},
      focus,
      zoomMuzzle,
      dispose: () => {},
    }))
    rendered = renderElement(
      <LockerArmoury
        weapon={weapon}
        place="main"
        classLabel="Assaut"
        slot={1}
        level={6}
        account={account}
        createShowcase={createShowcase}
        onWear={() => {}}
        onBack={onBack}
        onMountAttachment={onMount}
        {...extra}
      />,
    )
    await settle()
    return { ...rendered, shown, focus, zoomMuzzle, onMount, onBack }
  }

  const SMG = {
    id: "smg",
    rarity: 0,
    tunes: { damage: 1 },
    attachments: { muzzle: "compensator" },
  } satisfies LockerArmouryProps["weapon"]

  it("is the third tab of the page, beside the two others, and nothing of the attachments shows on them", async () => {
    await page()

    expect([...document.querySelectorAll('[role="radio"]')].map((element) => element.textContent)).toEqual(["RÉGLAGES", "APPARENCES", "ACCESSOIRES"])
    expect(document.querySelector('[aria-label="Emplacements d’accessoires"], .attachment-choice--look, .attachment-choice--mount')).toBeNull()
    expect(document.querySelector(".attachment-choice--tune")).not.toBeNull()

    click(tab("ACCESSOIRES")!)
    await settle()

    expect(document.querySelector(".weapon-page--columns")).not.toBeNull()
    expect(document.querySelector(".weapon-page__bottom, .locker-tune, .ui-stat")).toBeNull()
    // Three columns on one line under the title: the list on the left, the weapon in the middle, the card on the right.
    expect(document.querySelector(".weapon-page__list .attachment-list")).not.toBeNull()
    expect(document.querySelector(".weapon-page__stage canvas")).not.toBeNull()
    expect(card().textContent).toContain("Choisissez un emplacement pour voir ses accessoires.")

    // The other tabs frame the whole weapon again, with nothing of the attachments.
    click(tab("RÉGLAGES")!)
    await settle()
    expect(document.querySelector('[aria-label="Emplacements d’accessoires"], .attachment-choice--look, .attachment-choice--mount')).toBeNull()
    expect(document.querySelector(".attachment-choice--tune")).not.toBeNull()
  })

  it("says of a weapon not redone with its parts that its attachments are not yet available, and mounts nothing", async () => {
    const { onMount } = await page(
      {},
      {
        id: "rifle",
        rarity: 0,
        tunes: {},
      },
    )

    // No page to open: the tab is shut, and a click on it stays where one is.
    const shut = tab("ACCESSOIRES")!

    expect(shut.hasAttribute("data-disabled")).toBe(true)
    click(shut)
    await settle()
    expect(tab("RÉGLAGES")!.hasAttribute("data-checked")).toBe(true)
    expect(document.querySelector(".weapon-page__pending")).toBeNull()
    expect(document.querySelector('[aria-label="Emplacements d\'accessoires"]')).toBeNull()
    expect(button("SUPPRIMER")).toBeUndefined()
    expect(onMount).not.toHaveBeenCalled()
  })

  it("lists the mounts in the order of the owner's list with what is mounted on them, then the attachments of the mount opened, the weapon zoomed on it", async () => {
    const { shown, focus, onBack } = await page({}, SMG)

    click(tab("ACCESSOIRES")!)
    await settle()

    expect(names()).toEqual(MOUNTS)
    expect(choices().map(state)).toEqual(["Vide", "Compensateur", "Vide", "Vide", "Vide", "Vide", "Vide", "Vide", "Vide"])
    expect(choice("BOUCHE").querySelector("img")!.getAttribute("src")).toBe("/assets/pictures/attachments/mp5/attachments/compensator.png")
    expect(choice("OPTIQUE").querySelector("img")).toBeNull()
    expect(card().textContent).toContain("1 accessoire monté")
    expect(focus).toHaveBeenLastCalledWith(null)

    click(choice("CHARGEUR"))
    await settle()

    expect(title()).toBe("ACCESSOIRES · CHARGEUR")
    // The default of the mount comes first: the weapon's own part, its picture, mounted while nothing else is.
    expect(names()).toEqual(["Standard", "Chargeur étendu", "Tambour"])
    expect(choice("Standard").querySelector("img")!.getAttribute("src")).toBe("/assets/pictures/attachments/mp5/parts/magazine.png")
    expect(choice("Standard").getAttribute("aria-pressed")).toBe("true")
    expect(state(choice("Standard"))).toBe("Monté")
    // The stage frames the mount opened and shows the weapon as it is: the compensator kept, nothing on the magazine.
    expect(focus).toHaveBeenLastCalledWith("magazine")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", { muzzle: "compensator" })
    expect(document.querySelector(".weapon-page__stage canvas")!.getAttribute("aria-label")).toContain("zoomé sur l’emplacement ouvert")
    expect(card().textContent).toContain("Rien de monté sur cet emplacement.")

    // Under the pointer, an attachment is tried on the weapon at once, and said on the card.
    over(choice("Chargeur étendu"), "pointerover")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", { muzzle: "compensator", magazine: "extended-magazine" })
    expect(card().textContent).toContain("Chargeur étendu")
    over(choice("Chargeur étendu"), "pointerout")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", { muzzle: "compensator" })

    // Escape goes back one level: the mounts, then the page of the weapons.
    escape()
    expect(names()).toEqual(MOUNTS)
    expect(title()).toBe("MP5")
    expect(onBack).not.toHaveBeenCalled()
    escape()
    await settle()
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("opens the fire mods of an automatic weapon, tried on the weapon too, with the way it fires and its recoil on the card", async () => {
    const { shown } = await page({ level: 14 }, SMG)

    click(tab("ACCESSOIRES")!)
    await settle()
    click(choice("MODS DE TIR"))
    await settle()

    expect(title()).toBe("ACCESSOIRES · MODS DE TIR")
    // A burst selector for a weapon that fires held, waiting for its level; a trigger job is made for pressed weapons only, and is not here.
    expect(names()).toEqual(["Standard", "Sélecteur de rafale", "Détente de match"])
    expect(locked()).toEqual([null, "true", "true"])
    expect(state(choice("Sélecteur de rafale"))).toBe("Niveau 15")
    expect(choice("Standard").getAttribute("aria-pressed")).toBe("true")

    over(choice("Sélecteur de rafale"), "pointerover")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", { muzzle: "compensator", fire: "burst-selector" })
    const lines = [...card().querySelectorAll(".attachment-card__list li")]
    expect(lines.map((line) => line.textContent)).toEqual(["▲Recul100 % → 75 %", "▼TirAutomatique → Rafales de 3"])
    expect(lines.map((line) => line.classList.contains("attachment-card__up"))).toEqual([true, false])
  })

  it("mounts an open attachment on click, and takes it off with the default of the mount, and asks before buying what ROY buys", async () => {
    const buy = vi.fn(async (): Promise<AttachmentPurchase> => "paid")
    const { onMount, shown } = await page({ level: 12, onBuyAttachment: buy }, SMG)

    click(tab("ACCESSOIRES")!)
    await settle()
    click(choice("BOUCHE"))
    await settle()

    // The default first, the weapon's own muzzle cap; then the three of the muzzle, all open at level 12.
    expect(names()).toEqual(["Standard", "Silencieux", "Frein de bouche", "Compensateur"])
    expect(choice("Standard").querySelector("img")!.getAttribute("src")).toBe("/assets/pictures/attachments/mp5/parts/muzzle.png")
    expect(locked()).toEqual([null, null, null, null])
    expect(choice("Standard").getAttribute("aria-pressed")).toBe("false")
    expect(state(choice("Standard"))).toBe("")
    expect(choice("Compensateur").getAttribute("aria-pressed")).toBe("true")
    expect(state(choice("Compensateur"))).toBe("Monté")

    // Over the default, the weapon shows its part back and the card says nothing is mounted there.
    over(choice("Standard"), "pointerover")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", {})
    expect(card().textContent).toContain("Rien de monté sur cet emplacement.")
    over(choice("Standard"), "pointerout")
    expect(shown).toHaveBeenLastCalledWith("smg", "base", { muzzle: "compensator" })

    click(choice("Compensateur"))
    expect(onMount).not.toHaveBeenCalled()
    click(choice("Silencieux"))
    expect(onMount).toHaveBeenLastCalledWith({ slot: 1, weapon: "main", mount: "muzzle", attachment: "suppressor" })

    // No button to take an attachment off: the default of the mount does.
    expect(button("SUPPRIMER")).toBeUndefined()
    click(choice("Standard"))
    expect(onMount).toHaveBeenLastCalledWith({ slot: 1, weapon: "main", mount: "muzzle", attachment: null })

    // The sight: the lunette costs ROY, asked first, then paid, then mounted at once.
    click(button("RETOUR")!)
    click(choice("OPTIQUE"))
    await settle()

    expect(names()).toEqual(["Standard", "Viseur point rouge", "Lunette ×2"])
    expect(state(choice("Lunette ×2"))).toBe("900")
    click(choice("Lunette ×2"))
    expect(buy).not.toHaveBeenCalled()
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("Acheter cet accessoire ?")

    click(button("ACHETER")!)
    await settle()

    expect(buy).toHaveBeenCalledWith("scope-x2")
    expect(onMount).toHaveBeenLastCalledWith({ slot: 1, weapon: "main", mount: "sight", attachment: "scope-x2" })
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Achat réussi")
  })

  it("says what a shut attachment waits for, and a refusal of the server or of the bank, and mounts nothing then", async () => {
    const buy = vi.fn(async (): Promise<AttachmentPurchase> => "insufficient")
    const { onMount } = await page({ onBuyAttachment: buy }, SMG)

    click(tab("ACCESSOIRES")!)
    await settle()
    click(choice("BOUCHE"))
    await settle()

    // Level 6 opens the frein and the compensator; the silencieux waits for 8.
    expect(locked()).toEqual([null, "true", null, null])
    expect(state(choice("Silencieux"))).toBe("Niveau 8")
    click(choice("Silencieux"))
    expect(note()).toBe("Cet accessoire s’ouvre au niveau 8.")
    expect(onMount).not.toHaveBeenCalled()

    // The server refuses the change: said as the classes do.
    onMount.mockResolvedValue("locked")
    click(choice("Frein de bouche"))
    await settle()
    expect(note()).toBe("Votre niveau ne permet pas ce changement.")

    // The bank cannot pay: said under the list, nothing goes on the weapon.
    click(button("RETOUR")!)
    click(choice("OPTIQUE"))
    await settle()
    click(choice("Lunette ×2"))
    click(button("ACHETER")!)
    await settle()
    expect(buy).toHaveBeenCalledWith("scope-x2")
    expect(note()).toBe("Pas assez de ROY.")
    expect(onMount).toHaveBeenCalledTimes(1)
  })
})
