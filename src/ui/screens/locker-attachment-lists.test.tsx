// @vitest-environment jsdom
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import { attachmentOf } from "@/game/weapons/attachments"
import type { SkinAccount } from "@/shared/types/skins"
import { LockerAttachmentCard } from "@/ui/screens/locker-attachment-card"
import { changesOf } from "@/ui/screens/locker-attachment-wording"
import { LockerAttachments } from "@/ui/screens/locker-attachments"
import { LockerMounts } from "@/ui/screens/locker-mounts"
import { weaponOf } from "@/ui/screens/locker-wording"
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

const choices = () => [...document.querySelectorAll<HTMLButtonElement>(".attachment-choice")]

const names = () => choices().map((choice) => choice.querySelector(".attachment-choice__name")!.textContent)

const state = (choice: Element) => choice.querySelector(".attachment-choice__state")!.textContent

/** The choice of the list by its name: a mount or an attachment. */
const choice = (name: string) => choices().find((entry) => entry.querySelector(".attachment-choice__name")!.textContent === name)!

const over = (element: Element, type: "pointerover" | "pointerout") =>
  act(() => element.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })))

const click = (element: Element) => act(() => (element as HTMLElement).click())

const note = () => document.querySelector(".attachment-actions [role='status']")!.textContent

describe("the card of an attachment", () => {
  /** The card of the `root` shown: the first of the document is another's when two are shown at once. */
  const cardOf = (root: ParentNode) => root.querySelector(".attachment-card")!
  const lines = (root: ParentNode) => [...cardOf(root).querySelectorAll(".attachment-card__list li")].map((line) => line.textContent)
  const sides = (root: ParentNode) =>
    [...cardOf(root).querySelectorAll(".attachment-card__list li")].map((line) => (line.classList.contains("attachment-card__up") ? "up" : "down"))
  const render = (mount: string, id: string, weapon = "smg") =>
    renderElement(<LockerAttachmentCard weapon={weapon} mount={mount as never} attachment={attachmentOf(id)!} fought={{ damage: 1 }} mounted={{}} />)

  it("says what it changes and nothing else: each characteristic with its value before and after, up in green or down in red", () => {
    const rendered = render("muzzle", "compensator")
    const card = cardOf(rendered.container)

    expect(card.querySelector(".attachment-card__mount")!.textContent).toBe("BOUCHE")
    expect(card.querySelector(".attachment-card__name")!.textContent).toBe("Compensateur")
    expect(card.querySelector(".ui-note")!.textContent).toBe("Évacue les gaz vers le haut : le tir reste droit, l’arme plus longue à manier.")
    expect([...card.querySelectorAll(".attachment-card__side")].map((side) => side.textContent)).toEqual(["Avantages", "Inconvénients"])
    expect(lines(rendered.container)).toEqual(["▲PRÉCISION100 % de dispersion → 92 % de dispersion", "▼RECHARGEMENT1,1 s → 1,19 s"])
    expect(sides(rendered.container)).toEqual(["up", "down"])
    // No bars on the card: the six of the weapon are not shown here.
    expect(rendered.container.querySelector(".ui-stat")).toBeNull()
    rendered.unmount()
  })

  it("says of a fire mod how the weapon fires and how it recoils, and no characteristic of the workbench", () => {
    const burst = render("fire", "burst-selector")
    expect(cardOf(burst.container).querySelector(".attachment-card__mount")!.textContent).toBe("MODS DE TIR")
    expect(lines(burst.container)).toEqual(["▲Recul100 % → 75 %", "▼TirAutomatique → Rafales de 3"])
    burst.unmount()

    const job = render("fire", "trigger-job", "pistol")
    expect(lines(job.container)).toEqual(["▲TirPar pressions → Automatique", "▼Recul100 % → 125 %"])
    job.unmount()

    const match = render("fire", "match-trigger")
    expect(lines(match.container)).toEqual(["▲Recul, tir posé100 % → 50 %", "▼Recul, à la chaîne100 % → 115 %"])
    match.unmount()
  })

  it("names a mount alone when nothing is shown on it, and counts what is worn when no mount is opened", () => {
    const none = renderElement(<LockerAttachmentCard weapon="smg" mount="stock" attachment={null} fought={{}} mounted={{}} />)

    expect(cardOf(none.container).querySelector(".attachment-card__name")!.textContent).toBe("Aucun")
    expect(cardOf(none.container).querySelector(".attachment-card__sides")).toBeNull()
    none.unmount()

    const worn = renderElement(
      <LockerAttachmentCard weapon="smg" mount={null} attachment={null} fought={{}} mounted={{ muzzle: "compensator", magazine: "extended-magazine" }} />,
    )

    expect(cardOf(worn.container).querySelector(".attachment-card__name")!.textContent).toBe("2 accessoires montés")
    expect(cardOf(worn.container).querySelector(".ui-note")!.textContent).toBe("Choisissez un emplacement pour voir ses accessoires.")
    worn.unmount()
  })

  it("counts what an attachment adds on top of what the weapon fights with", () => {
    const { gains, losses } = changesOf(weaponOf("rifle")!, { damage: 2, magazine: 1 }, attachmentOf("extended-magazine")!)

    expect(gains).toEqual([{ stat: "magazine", label: "CHARGEUR", before: "35 balles", after: "45 balles", gain: true }])
    expect(losses).toEqual([{ stat: "reload", label: "RECHARGEMENT", before: "1,2 s", after: "1,3 s", gain: false }])
  })
})

describe("the lists", () => {
  it("shows the attachments of a mount with their picture and their name: the mounted one ticked, the shut ones with what opens them", () => {
    const onTry = vi.fn()
    const rendered = renderElement(
      <LockerAttachments
        weapon="smg"
        mount="muzzle"
        worn="compensator"
        slot={1}
        place="main"
        level={6}
        owned={[]}
        account={account}
        onTry={onTry}
        onMount={async () => null}
        onBack={() => {}}
      />,
    )

    expect(names()).toEqual(["Standard", "Silencieux", "Frein de bouche", "Compensateur"])
    expect(choices().map((entry) => entry.querySelector("img")!.getAttribute("src"))).toEqual([
      "/assets/pictures/attachments/mp5/parts/muzzle.png",
      "/assets/pictures/attachments/mp5/attachments/suppressor.png",
      "/assets/pictures/attachments/mp5/attachments/muzzle-brake.png",
      "/assets/pictures/attachments/mp5/attachments/compensator.png",
    ])
    expect(state(choice("Standard"))).toBe("")
    expect(choice("Standard").getAttribute("aria-pressed")).toBe("false")
    expect(state(choice("Silencieux"))).toBe("Niveau 8")
    expect(state(choice("Frein de bouche"))).toBe("")
    expect(choice("Compensateur").getAttribute("aria-pressed")).toBe("true")
    expect(state(choice("Compensateur"))).toBe("Monté")
    expect(choice("Compensateur").querySelector(".ui-check")).not.toBeNull()

    // What is under the pointer is told to be tried on the weapon, the default as nothing mounted there; nothing else is asked.
    over(choice("Frein de bouche"), "pointerover")
    expect(onTry).toHaveBeenLastCalledWith("muzzle-brake")
    over(choice("Frein de bouche"), "pointerout")
    expect(onTry).toHaveBeenLastCalledWith(null)
    over(choice("Standard"), "pointerover")
    expect(onTry).toHaveBeenLastCalledWith("default")
    rendered.unmount()
  })

  it("marks the default as mounted where nothing is, with the picture of its part or an empty frame where the mount adds", () => {
    const onTry = vi.fn()
    const muzzle = renderElement(
      <LockerAttachments
        weapon="smg"
        mount="muzzle"
        worn={null}
        slot={1}
        place="main"
        level={6}
        owned={[]}
        account={account}
        onTry={onTry}
        onMount={async () => null}
        onBack={() => {}}
      />,
    )

    expect(choice("Standard").getAttribute("aria-pressed")).toBe("true")
    expect(state(choice("Standard"))).toBe("Monté")
    expect(choice("Standard").querySelector(".ui-check")).not.toBeNull()
    // Nothing mounted: the pointer over the default says what is, not a change.
    over(choice("Standard"), "pointerover")
    expect(onTry).toHaveBeenLastCalledWith(null)
    muzzle.unmount()

    const side = renderElement(
      <LockerAttachments
        weapon="smg"
        mount="side"
        worn={null}
        slot={1}
        place="main"
        level={6}
        owned={[]}
        account={account}
        onTry={() => {}}
        onMount={async () => null}
        onBack={() => {}}
      />,
    )

    expect(names()).toEqual(["Standard", "Laser", "Lampe tactique"])
    expect(choice("Standard").querySelector("img")).toBeNull()
    expect(choice("Standard").querySelector(".attachment-choice__blank")).not.toBeNull()
    side.unmount()
  })

  it("says a refusal of the server as the classes do", async () => {
    const rendered = renderElement(
      <LockerAttachments
        weapon="smg"
        mount="muzzle"
        worn={null}
        slot={1}
        place="main"
        level={6}
        owned={[]}
        account={account}
        onTry={() => {}}
        onMount={async () => "locked"}
        onBack={() => {}}
      />,
    )

    click(choice("Compensateur"))
    await settle()
    expect(note()).toBe("Votre niveau ne permet pas ce changement.")
    rendered.unmount()
  })

  it("lists the mounts of a weapon alone in the order of the owner's list, with what is mounted on each, and opens one", () => {
    const open = vi.fn()
    const rendered = renderElement(<LockerMounts weapon="smg" worn={{ muzzle: "compensator" }} onOpen={open} />)

    expect(names()).toEqual(MOUNTS)
    expect(choices().map(state)).toEqual(["Vide", "Compensateur", "Vide", "Vide", "Vide", "Vide", "Vide", "Vide", "Vide"])
    expect(choice("OPTIQUE").querySelector("img")).toBeNull()
    expect(choice("OPTIQUE").querySelector(".attachment-choice__blank")).not.toBeNull()

    click(choice("CHARGEUR"))
    expect(open).toHaveBeenCalledWith("magazine")
    click(choice("MODS DE TIR"))
    expect(open).toHaveBeenCalledWith("fire")
    rendered.unmount()
  })
})
