// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { tunesAt } from "@/game/data/progression"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { HudMod, HudWeapon } from "@/shared/types/hud"
import { renderElement } from "@/ui/test-helpers/render-element"
import { lockedAt } from "@/ui/screens/level-up-wording"
import { changeOf } from "@/ui/screens/locker-stats"
import { tuneCeiling, tuneLevel, tunesLine, tunesOfWeapon, weaponLine, weaponOf } from "@/ui/screens/locker-wording"
import { InventoryScreen, type InventoryScreenProps } from "@/ui/screens/inventory-screen"

const COMMON = { name: "COMMUN", color: "#cfc7e6" }
const RARE = { name: "RARE", color: "#5aa9ff" }

/** An M4A1 of rare rarity, two levels of damage and one of cadence bought on it: its rarity opens two. */
const rifle = (extra: Partial<HudWeapon> = {}): HudWeapon => ({
  id: "rifle",
  name: "M4A1",
  type: "FUSIL D'ASSAUT",
  model: "m4a1",
  rarity: RARE,
  magazine: 30,
  reserve: 120,
  skin: "base",
  tunes: { damage: 2, rate: 1 },
  tuneLevels: 2,
  ...extra,
})

const knife: HudWeapon = {
  id: "axe",
  name: "COUTEAU",
  type: "MÊLÉE",
  model: "knife",
  rarity: COMMON,
  skin: "base",
  tunes: {},
  tuneLevels: 1,
}

const mod = (id: string, level: number, levels: number): HudMod => ({
  id,
  name: id.toUpperCase(),
  desc: `Ce que ${id} donne.`,
  col: "#ffffff",
  rarity: RARE,
  level,
  levels,
})

const MODS = [
  mod("chargeurs-xl", 2, 3),
  mod("pied-ferme", 1, 2),
]

const settle = () => act(async () => {})

const click = (element: Element) => act(() => (element as HTMLElement).click())

const escape = () => act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))

const tab = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((element) => element.textContent === label)!

const tile = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".weapon-cards .locker-tune")].find((entry) => entry.querySelector(".ui-card__title")!.textContent === name)!

describe("InventoryScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  /** The page of a run: an M4A1 in hand, an empty slot, the knife; the weapon drawn by a showcase that is asked what it shows. */
  const show = (props: Partial<InventoryScreenProps> = {}) => {
    const weapon = vi.fn(async (_id: string, _skin?: string) => {})
    const createShowcase = vi.fn(
      async () =>
        ({
          weapon,
          weapons: async () => {},
          model: async () => {},
          turn: () => {},
          pose: () => {},
          rest: () => {},
          dispose: () => {},
        }) as unknown as ModelShowcase,
    )
    const onBack = vi.fn()
    rendered = renderElement(
      <InventoryScreen
        weapons={{
          activeSlot: 0,
          items: [rifle(), null, knife],
        }}
        mods={MODS}
        supplies={{ grenade: 3, medkit: 1 }}
        level={0}
        createShowcase={createShowcase}
        onBack={onBack}
        {...props}
      />,
    )
    const container = rendered.container
    const carried = () => [...container.querySelectorAll<HTMLElement>(".inventory__carried > button")]
    return { container, carried, weapon, createShowcase, onBack }
  }

  it("is the page of the weapon of the casier, read only: the weapon in its skin, its card, its bars and its tiles, and nothing to buy", async () => {
    const { container, weapon } = show({
      weapons: {
        activeSlot: 0,
        items: [rifle({ skin: "sakura" }), null, knife],
      },
    })
    await settle()

    expect(weapon).toHaveBeenCalledOnce()
    expect(weapon).toHaveBeenCalledWith("rifle", "sakura", {})

    // The card of the weapon, as the casier's: its category, its rarity, its levels, and the line on what it is good at.
    const card = container.querySelector('[aria-label="Arme"]')!
    expect([...card.querySelectorAll("dt")].map((term) => term.textContent)).toEqual(["Catégorie", "Rareté", "Niveaux"])
    expect(card.textContent).toContain("FUSIL D'ASSAUT")
    expect(card.textContent).toContain("RARE")
    expect(card.textContent).toContain(tunesLine({ damage: 2, rate: 1 }, 1)!)
    expect(card.querySelector(".ui-note")!.textContent).toBe(weaponLine(weaponOf("rifle")!))
    expect(container.querySelectorAll('[aria-label="Statistiques"] .ui-stat')).toHaveLength(6)

    // The tiles of the workbench, as the casier's: four pips, the change of the next level, the padlock and what it waits for, the ceiling reached.
    const tiles = [...container.querySelectorAll<HTMLElement>(".weapon-cards .locker-tune")]
    expect(tiles).toHaveLength(tunesOfWeapon("rifle").length)
    expect(tile("DÉGÂTS").querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Niveau 2 sur 4")
    expect(tile("DÉGÂTS").querySelector(".locker-tune__change")!.textContent).toBe(changeOf("rifle", { damage: 2, rate: 1 }, "damage"))
    expect(tile("DÉGÂTS").querySelector(".locker-tune__full")!.textContent).toBe(tuneCeiling(1))
    expect(tile("CADENCE DE TIR").querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Niveau 1 sur 4")
    if (!tunesAt(0).includes("rate")) expect(tile("CADENCE DE TIR").querySelector(".ui-option__badge")!.textContent).toBe(lockedAt(tuneLevel("rate")!))

    // No price, no workbench offer, nothing to click in the tab.
    const content = container.querySelector(".bui-content")!
    expect(content.querySelectorAll("button")).toHaveLength(0)
    expect(content.textContent).not.toContain("ROY")
    expect(content.textContent).not.toContain("ACHETER")

    // The knife: the tiles of a blade, and the stage follows.
    click([...container.querySelectorAll<HTMLElement>(".inventory__carried > button")][1]!)
    await settle()
    expect(weapon).toHaveBeenLastCalledWith("axe", "base", {})
    expect(tile("COUPS CRITIQUES")).toBeDefined()
    expect(container.querySelector('[aria-label="Arme"]')!.textContent).toContain("Aucun")
  })

  it("says the preview unavailable where the game draws nothing", () => {
    const { container } = show({ createShowcase: undefined })

    expect(container.querySelector(".wardrobe__note")!.textContent).toBe("Aperçu indisponible.")
  })

  it("shows the weapon with what is mounted on it, and its bars and its tiles as the attachments leave them", async () => {
    const { container, weapon } = show({
      weapons: {
        activeSlot: 0,
        items: [
          rifle({
            attachments: { muzzle: "suppressor", magazine: "extended-magazine" },
          }),
          null,
          knife,
        ],
      },
    })
    await settle()

    expect(weapon).toHaveBeenCalledWith("rifle", "base", { muzzle: "suppressor", magazine: "extended-magazine" })
    // The levels stay those of the workbench; the bars and the next level count what is mounted.
    expect(container.querySelector('[aria-label="Arme"]')!.textContent).toContain(tunesLine({ damage: 2, rate: 1 }, 1)!)
    expect(tile("DÉGÂTS").querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Niveau 2 sur 4")
    expect(tile("DÉGÂTS").querySelector(".locker-tune__change")!.textContent).toBe(
      changeOf("rifle", { damage: 1, rate: 1, accuracy: 1, magazine: 2, reload: -1 }, "damage"),
    )
    const stats = container.querySelector(".weapon-page__stats")!.textContent
    expect(stats).toContain("Chargeur40")
    expect(stats).toContain("92 %")
    expect(stats).toContain("1,3 s")
  })

  it("lists the mods owned on the second tab, their level out of their last, and nothing without one", () => {
    const { container } = show()
    expect(container.querySelector(".inventory__mod")).toBeNull()

    click(tab("MODS"))
    const cards = [...container.querySelectorAll<HTMLElement>(".inventory__mod")]
    expect(cards.map((entry) => entry.querySelector(".ui-card__title")!.textContent)).toEqual(["CHARGEURS-XL", "PIED-FERME"])
    expect(cards[0]!.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Niveau 2 sur 3")
    expect(cards[0]!.textContent).toContain("Ce que chargeurs-xl donne.")
    expect(container.querySelector('[aria-label="Arme"]')).toBeNull()

    click(tab("ARME"))
    expect(container.querySelector(".inventory__mod")).toBeNull()
    expect(container.querySelector('[aria-label="Arme"]')).not.toBeNull()

    rendered!.unmount()
    const empty = show({
      mods: [],
    })
    click(tab("MODS"))
    expect(empty.container.textContent).toContain("Aucun mod. Terminez une vague pour en choisir.")
  })

  it("goes back on Escape", () => {
    const { onBack } = show()

    escape()

    expect(onBack).toHaveBeenCalledOnce()
  })
})
