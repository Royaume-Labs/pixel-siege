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
  const categories = () => [...document.querySelectorAll<HTMLElement>(".attachment-choice--category")]
  const looks = () => [...document.querySelectorAll<HTMLElement>(".attachment-choice--look:not(.attachment-choice--category)")]
  const lookCard = () => document.querySelector<HTMLElement>('[aria-label="Apparence"]')!

  it("offers the three tabs of the weapon as the game's radios, one of them checked", async () => {
    await openWeapon()

    const radios = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]

    expect(radios.map((radio) => radio.textContent)).toEqual(["RÉGLAGES", "APPARENCES", "ACCESSOIRES"])
    expect(radios.map((radio) => radio.hasAttribute("data-checked"))).toEqual([true, false, false])
    expect(document.querySelector('[role="tab"]')).toBeNull()
    // The three columns on every tab: the list, the stage, the card.
    expect(document.querySelector(".weapon-page--columns")).not.toBeNull()
  })

  it("shows the looks in the three columns: the categories on the left, and under the one opened its looks as lines; the card of the look on the right", async () => {
    const wear = vi.fn()
    const wearFinish = vi.fn()
    const { weapon, zoomMuzzle, shoot } = await openWeapon("main", { onWear: wear, onWearFinish: wearFinish })
    click(tab("APPARENCES"))
    await settle()

    // The categories alone: a line each, with the picture and the name of what is worn and how many; the card of what is worn.
    expect(title()).toBe("APPARENCES")
    expect(looks()).toHaveLength(0)
    expect(categories().map((line) => line.querySelector(".attachment-choice__name")!.textContent)).toEqual(["SKIN", "FINITION DE TIR"])
    expect(categories()[0]!.textContent).toContain("Standard · 3 possédés")
    expect(categories()[0]!.querySelector("img")!.getAttribute("src")).toBe("/assets/textures/skins/mp5/default-icon.png")
    expect(categories()[1]!.querySelector("img")!.getAttribute("src")).toBe("/assets/pictures/finishes/ember.png")
    expect(categories()[1]!.textContent).toContain("Braise · 2 possédés")
    expect(categories().map((line) => line.getAttribute("aria-pressed"))).toEqual(["false", "false"])
    expect(lookCard().textContent).toContain("Braise")
    expect(document.querySelector(".row-pager, .weapon-page__bottom")).toBeNull()

    // The skins under their category, tried under the pointer, worn on click.
    click(categories()[0]!)
    expect(title()).toBe("APPARENCES · SKIN")
    await settle()
    expect(zoomMuzzle).toHaveBeenLastCalledWith(false)
    expect(categories()[0]!.getAttribute("aria-pressed")).toBe("true")
    const skins = looks()

    // The default look, then the pack's own skin « Standard », each with its own vignette.
    expect(skins.map((skin) => skin.querySelector(".attachment-choice__name")!.textContent)).toEqual(["Standard", "Standard", "Sakura"])
    expect(skins.map((skin) => skin.querySelector("img")!.getAttribute("src"))).toEqual([
      "/assets/textures/skins/mp5/default-icon.png",
      "/assets/textures/skins/mp5/standard-icon.png",
      "/assets/textures/skins/mp5/sakura-icon.png",
    ])
    expect(skins.map((skin) => skin.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"])
    // Only the one worn says so: in the casier, what is listed is owned.
    expect(skins[0]!.querySelector(".attachment-choice__state")!.textContent).toBe("CommuneÉquipé")
    expect(skins[1]!.textContent).not.toContain("Équipé")
    expect(skins[1]!.textContent).not.toContain("Possédé")

    // Under the pointer, the skin is tried on the weapon at once, and its card shows it; leaving, the one worn comes back.
    const over = (element: Element, type: string) => act(() => element.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })))
    weapon.mockClear()
    over(skins[2]!, "pointerover")
    expect(weapon.mock.lastCall!.slice(0, 2)).toEqual(["smg", "sakura"])
    expect(lookCard().textContent).toContain("Sakura")
    expect(lookCard().querySelector(".attachment-card__buy")!.textContent).toBe("ÉQUIPER")
    over(skins[2]!, "pointerout")
    expect(weapon.mock.lastCall!.slice(0, 2)).toEqual(["smg", "base"])
    expect(lookCard().textContent).toContain("Équipé")

    over(skins[2]!, "pointerover")
    click(lookCard().querySelector<HTMLButtonElement>(".attachment-card__buy")!)
    expect(wear).toHaveBeenLastCalledWith("smg", "sakura")
    click(skins[1]!)
    expect(wear).toHaveBeenLastCalledWith("smg", "standard")

    // Escape comes back to the categories, then the tab leaves the page of the weapon.
    escape()
    expect(title()).toBe("APPARENCES")
    expect(looks()).toHaveLength(0)
    expect(categories().map((line) => line.getAttribute("aria-pressed"))).toEqual(["false", "false"])

    // The finishes of a shot under theirs: « Aucune » first, then those owned; the stage frames the muzzle there, the whole weapon everywhere else.
    click(categories()[1]!)
    expect(title()).toBe("APPARENCES · FINITION DE TIR")
    await settle()
    expect(zoomMuzzle).toHaveBeenLastCalledWith(true)
    const finishesShown = looks()

    expect(finishesShown.map((finish) => finish.querySelector(".attachment-choice__name")!.textContent)).toEqual(["Aucune", "Braise", "Or"])
    expect(finishesShown.map((finish) => finish.querySelector("img")?.getAttribute("src") ?? null)).toEqual([
      null,
      "/assets/pictures/finishes/ember.png",
      "/assets/pictures/finishes/gold.png",
    ])
    expect(finishesShown.map((finish) => finish.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"])
    expect(finishesShown[1]!.querySelector(".attachment-choice__state")!.textContent).toBe("CommuneÉquipé")
    expect(finishesShown[2]!.textContent).not.toContain("Équipé")
    expect(lookCard().textContent).toContain("Braise")
    expect(lookCard().querySelector(".attachment-card__buy")).toBeNull()

    // A finish chosen is worn and shot at once with its colours; « Aucune » too, with the look of the base.
    const base = SHOT_EFFECTS.smg ?? DEFAULT_SHOT_EFFECTS
    click(finishesShown[2]!)
    expect(wearFinish).toHaveBeenCalledWith("gold")
    expect(shoot).toHaveBeenLastCalledWith(finishedEffects(base, finishOf("gold")!))
    click(finishesShown[0]!)
    expect(wearFinish).toHaveBeenLastCalledWith(null)
    expect(shoot).toHaveBeenLastCalledWith(base)
  })

  it("marks no finish as worn when none is, and wears one from its line", async () => {
    const wearFinish = vi.fn()
    await openWeapon("main", {
      finishes: {
        owned: ["ember"],
        worn: null,
      },
      onWearFinish: wearFinish,
    })
    click(tab("APPARENCES"))
    expect(categories()[1]!.textContent).toContain("Aucune · 1 possédé")
    click(categories()[1]!)

    expect(looks()[0]!.textContent).toContain("Aucune")
    expect(looks()[0]!.getAttribute("aria-pressed")).toBe("true")
    click(looks()[1]!)
    expect(wearFinish).toHaveBeenCalledWith("ember")
  })

  it("shows the three colours of a finish of a shot the game has no picture for, on its line and on its card", async () => {
    vi.mocked(finishPicture).mockReturnValue(undefined)
    await openWeapon("main", {
      finishes: {
        owned: ["ember"],
        worn: "ember",
      },
    })
    click(tab("APPARENCES"))

    expect(categories()[1]!.querySelectorAll(".locker-tile__swatches span")).toHaveLength(3)
    expect(categories()[1]!.querySelector("img")).toBeNull()
    click(categories()[1]!)

    expect(looks()[1]!.querySelectorAll(".locker-tile__swatches span")).toHaveLength(3)
    expect(lookCard().querySelectorAll(".locker-tile__swatches span")).toHaveLength(3)
    expect(lookCard().textContent).toContain("Braise")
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

  it("offers no finish of a shot on a blade: the skin alone", async () => {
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

    expect(categories().map((line) => line.querySelector(".attachment-choice__name")!.textContent)).toEqual(["SKIN"])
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
