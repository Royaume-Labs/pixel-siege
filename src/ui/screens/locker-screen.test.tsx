// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { finishPicture } from "@/game/data/finish-pictures"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import { finishOf, finishedEffects } from "@/game/data/shot-finishes"
import { renderElement } from "@/ui/test-helpers/render-element"
import { LockerScreen } from "@/ui/screens/locker-screen"
import { button, classes, click, dialog, escape, mount, openWeapon, settle, tiles, title, unmountLocker, way } from "@/ui/screens/locker-fixture"

// A mock of the pictures of the finishes, to say the game has none for one.
vi.mock("@/game/data/finish-pictures", async (original) => {
  const real = await original<typeof import("@/game/data/finish-pictures")>()
  return {
    finishPicture: vi.fn(real.finishPicture),
  }
})

describe("LockerScreen", () => {
  afterEach(() => {
    vi.mocked(finishPicture).mockRestore()
  })
  const tab = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent === label)!
  const lines = () => [...document.querySelectorAll<HTMLElement>('[aria-label="Apparences"] button')]
  const names = () => lines().map((line) => line.querySelector(".attachment-choice__name")!.textContent)
  /** The lines marked worn, by name: one alone, always. */
  const marked = () =>
    lines()
      .filter((line) => line.getAttribute("aria-pressed") === "true")
      .map((line) => line.querySelector(".attachment-choice__name")!.textContent)
  const lookCard = () => document.querySelector<HTMLElement>('[aria-label="Apparence"]')!
  const over = (element: Element, type: string) => act(() => element.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })))

  it("offers the three tabs of the weapon as the game's radios, one of them checked", async () => {
    await openWeapon()

    const radios = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]

    expect(radios.map((radio) => radio.textContent)).toEqual(["RÉGLAGES", "APPARENCES", "ACCESSOIRES"])
    expect(radios.map((radio) => radio.hasAttribute("data-checked"))).toEqual([true, false, false])
    expect(radios.map((radio) => radio.hasAttribute("disabled"))).toEqual([false, false, false])
    expect(document.querySelector('[role="tab"]')).toBeNull()
    expect(document.querySelector(".weapon-page--columns")).not.toBeNull()
  })

  it("shuts the tab of the attachments of a weapon that has none: greyed, and a click on it stays where one is", async () => {
    const { container } = await mount(
      {},
      {
        classes: [
          {
            ...classes()[0]!,
            main: {
              id: "ak47",
              rarity: 0,
              tunes: {},
            },
          },
          null,
          null,
        ],
      },
    )
    click(way(tiles(container)[0]!))
    await settle()
    click(way(tiles()[0]!))
    await settle()

    const shut = tab("ACCESSOIRES")!
    expect(shut.hasAttribute("data-disabled")).toBe(true)
    click(shut)
    await settle()

    expect(tab("RÉGLAGES")!.hasAttribute("data-checked")).toBe(true)
    expect(document.querySelector('[aria-label="Emplacements d\'accessoires"], .weapon-page__pending')).toBeNull()
  })

  it("shows the looks as one plain list under their headings, the look of the base a line among the others, one alone marked worn", async () => {
    await openWeapon()
    click(tab("APPARENCES"))
    await settle()

    expect(title()).toBe("APPARENCES")
    const headings = [...document.querySelectorAll<HTMLElement>('[aria-label="Apparences"] p')].map((heading) => heading.textContent)

    expect(headings).toEqual(["Skin", "Finition de tir"])
    // The default look, the pack's own skin « Standard », « Sakura »; then « Aucune » and the finishes owned.
    expect(names()).toEqual(["Standard", "Standard", "Sakura", "Aucune", "Braise", "Or"])
    // The base is worn among the skins, « Braise » among the finishes: one alone each, the headings never.
    expect(marked()).toEqual(["Standard", "Braise"])
    expect(lines()[0]!.querySelector(".attachment-choice__state")!.textContent).toBe("CommuneÉquipé")
    expect(lines()[1]!.textContent).not.toContain("Équipé")
    expect(lines()[1]!.textContent).not.toContain("Possédé")
    expect(lines()[3]!.querySelector("img")).toBeNull()
    expect(lines()[0]!.querySelector("img")!.getAttribute("src")).toBe("/assets/textures/skins/mp5/default-icon.png")
    expect(lines()[1]!.querySelector("img")!.getAttribute("src")).toBe("/assets/textures/skins/mp5/standard-icon.png")
    expect(lines()[4]!.querySelector("img")!.getAttribute("src")).toBe("/assets/pictures/finishes/ember.png")
    expect(document.querySelector(".row-pager, .weapon-cards, .weapon-page__bottom")).toBeNull()
    // The card says the look worn.
    expect(lookCard().textContent).toContain("Standard")
    expect(lookCard().textContent).toContain("Équipé")
    expect(lookCard().querySelector("button")).toBeNull()
  })

  it("marks the base alone when the skin worn is none of those listed, and the skin worn alone when it is the pack's", async () => {
    await openWeapon("main", {
      account: {
        currency: "roy",
        balance: 10,
        owned: ["smg:standard"],
        equipped: { smg: "ghost" },
      },
    })
    click(tab("APPARENCES"))
    expect(names().slice(0, 2)).toEqual(["Standard", "Standard"])
    expect(marked()).toEqual(["Standard", "Braise"])
    expect(lines()[0]!.getAttribute("aria-pressed")).toBe("true")
    unmountLocker()

    await openWeapon("main", {
      account: {
        currency: "roy",
        balance: 10,
        owned: ["smg:standard"],
        equipped: { smg: "standard" },
      },
    })
    click(tab("APPARENCES"))
    expect(marked()).toEqual(["Standard", "Braise"])
    expect(lines()[1]!.getAttribute("aria-pressed")).toBe("true")
    expect(lines()[0]!.getAttribute("aria-pressed")).toBe("false")
  })

  it("wears a skin on click and says so at once; a second click on the worn one asks nothing", async () => {
    const wear = vi.fn()
    const { weapon } = await openWeapon("main", { onWear: wear })
    click(tab("APPARENCES"))
    await settle()

    // Under the pointer, the skin is tried on the weapon and its card offers to wear it.
    over(lines()[2]!, "pointerover")
    expect(weapon.mock.lastCall!.slice(0, 2)).toEqual(["smg", "sakura"])
    expect(lookCard().textContent).toContain("Sakura")
    expect(lookCard().querySelector("button")!.textContent).toBe("ÉQUIPER")
    click(lines()[2]!)
    expect(wear).toHaveBeenCalledTimes(1)
    expect(wear).toHaveBeenLastCalledWith("smg", "sakura")
    // The card's way wears the look shown too, once.
    click(lookCard().querySelector("button")!)
    expect(wear).toHaveBeenCalledTimes(2)
    // The worn one, asked again: nothing, by the line nor by the card.
    over(lines()[2]!, "pointerout")
    click(lines()[0]!)
    expect(wear).toHaveBeenCalledTimes(2)
    expect(lookCard().querySelector("button")).toBeNull()
  })

  it("wears a finish on click and shoots it at once; the worn one and « Aucune » worn again ask nothing", async () => {
    const wearFinish = vi.fn()
    const { shoot } = await openWeapon("main", { onWearFinish: wearFinish })
    click(tab("APPARENCES"))
    await settle()

    const base = SHOT_EFFECTS.smg ?? DEFAULT_SHOT_EFFECTS
    click(lines()[5]!)
    expect(wearFinish).toHaveBeenCalledTimes(1)
    expect(wearFinish).toHaveBeenLastCalledWith("gold")
    expect(shoot).toHaveBeenLastCalledWith(finishedEffects(base, finishOf("gold")!))
    click(lines()[4]!)
    expect(wearFinish).toHaveBeenCalledTimes(1)
    click(lines()[3]!)
    expect(wearFinish).toHaveBeenCalledTimes(2)
    expect(wearFinish).toHaveBeenLastCalledWith(null)
    expect(shoot).toHaveBeenLastCalledWith(base)
  })

  it("marks « Aucune » alone when the finish worn is none of those owned", async () => {
    await openWeapon("main", {
      finishes: {
        owned: ["ember"],
        worn: "ghost",
      },
    })
    click(tab("APPARENCES"))

    expect(names()).toEqual(["Standard", "Standard", "Sakura", "Aucune", "Braise"])
    expect(marked()).toEqual(["Standard", "Aucune"])
  })

  it("shows the three colours of a finish of a shot the game has no picture for, on its line", async () => {
    vi.mocked(finishPicture).mockReturnValue(undefined)
    await openWeapon("main", {
      finishes: {
        owned: ["ember"],
        worn: "ember",
      },
    })
    click(tab("APPARENCES"))

    const last = lines().at(-1)!

    expect(last.querySelectorAll(".locker-tile__swatches span")).toHaveLength(3)
    expect(last.querySelector("img")).toBeNull()
    vi.mocked(finishPicture).mockRestore()
  })

  it("plays a shot under the stage of the looks, with the finish worn and the look of the base without one", async () => {
    const { shoot } = await openWeapon("main", {
      finishes: {
        owned: ["ember"],
        worn: "ember",
      },
    })
    expect(document.querySelector(".weapon-page__shoot")).toBeNull()
    click(tab("APPARENCES"))

    const base = SHOT_EFFECTS.smg ?? DEFAULT_SHOT_EFFECTS
    click(document.querySelector<HTMLButtonElement>(".weapon-page__shoot")!)
    expect(shoot).toHaveBeenLastCalledWith(finishedEffects(base, finishOf("ember")!))
    unmountLocker()

    const bare = await openWeapon("main", {
      finishes: {
        owned: [],
        worn: null,
      },
    })
    click(tab("APPARENCES"))
    click(document.querySelector<HTMLButtonElement>(".weapon-page__shoot")!)
    expect(bare.shoot).toHaveBeenLastCalledWith(base)
  })

  it("offers no finish of a shot on a blade: the skins alone under their heading", async () => {
    const { container } = await mount(
      {},
      {
        classes: [
          {
            ...classes()[0]!,
            main: {
              id: "axe",
              rarity: 0,
              tunes: {},
            },
          },
          null,
          null,
        ],
      },
    )
    click(way(tiles(container)[0]!))
    await settle()
    click(way(tiles()[0]!))
    await settle()
    click(tab("APPARENCES"))

    expect([...document.querySelectorAll<HTMLElement>('[aria-label="Apparences"] p')].map((heading) => heading.textContent)).toEqual(["Skin"])
    expect(names()).not.toContain("Aucune")
  })

  it("ends the card of a tune with its button: nothing under it, and no arrow before « Maintenant »", async () => {
    await openWeapon()

    const card = document.querySelector<HTMLElement>('[aria-label="Réglage"]')!
    const last = card.lastElementChild!

    expect(last.tagName).toBe("BUTTON")
    expect(card.textContent).not.toContain("de Assaut")
    expect([...card.querySelectorAll(".attachment-card__arrow")].map((arrow) => arrow.textContent)).toEqual(["", ""])
    expect(card.textContent).toContain("Maintenant")
    expect(card.textContent).toContain("Suivant")
  })

  it("walks back through the screens with Escape, and the way out of the casier at the end", async () => {
    const back = vi.fn()
    const { container } = await openWeapon("main", { onBack: back })

    escape()
    expect(title()).toBe("Assaut")
    escape()
    expect(title()).toBe("CLASSES")
    escape()
    expect(back).toHaveBeenCalledTimes(1)
    expect(container.querySelector(".casier")).not.toBeNull()
  })

  it("offers the prestige on the classes once the last level is reached, asking first, and saying what comes back and what stays", async () => {
    const { prestige, container } = await mount({}, { level: 50, ready: true })

    expect(button("PRESTIGE", container)).toBeDefined()
    click(button("PRESTIGE", container))
    expect(dialog().textContent).toContain("les armes, les mods et les difficultés sont à débloquer de nouveau")
    expect(dialog().textContent).toContain("Votre rang, vos skins, vos classes et vos cosmétiques restent")
    click(button("PRESTIGE", dialog()))
    expect(prestige).toHaveBeenCalledTimes(1)
  })

  it("says that there is no profile rather than showing a class", () => {
    const shown = renderElement(<LockerScreen account={null} onWear={() => {}} onBack={() => {}} />)

    expect(title()).toBe("CASIER")
    expect(shown.container.querySelector('[role="status"]')!.textContent).toBe("Profil indisponible.")
  })
})
