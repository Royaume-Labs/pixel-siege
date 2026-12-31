// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WardrobeScreen, type WardrobeScreenProps } from "@/ui/screens/wardrobe-screen"
import { ownedLook } from "@/game/data/wardrobe"
import type { Look } from "@/ui/hooks/use-wardrobe"

const piece = (id: string, slot: string, name: string) => ({ id, slot, name })

const HELMETS = [
  piece("helmet_02", "helmet", "Casque SWAT"),
  piece("knights_helmet_01", "helmet", "Heaume"),
  piece("helmet_01", "helmet", "Casque tactique"),
]

const props = (): WardrobeScreenProps => ({
  slots: ["helmet", "top"],
  collections: [
    {
      id: "a",
      file: "kingdom",
      name: "Royaume (les 10 soldats)",
      pieces: [HELMETS[0]!, HELMETS[2]!, piece("top_01", "top", "Haut")],
      outfits: [
        {
          number: 1,
          name: "Soldat de base",
          pieces: { helmet: "helmet_01", top: "top_01" },
        },
      ],
    },
    {
      id: "b",
      file: "knights",
      name: "Chevaliers",
      pieces: [HELMETS[1]!],
      outfits: [
        {
          number: 1,
          name: "Chevalier",
          pieces: { helmet: "knights_helmet_01", top: "" },
        },
      ],
    },
  ],
  defaults: { helmet: "helmet_01", top: "top_01" },
  createPreview: () => new Promise(() => {}),
  owned: new Set(["helmet_01", "helmet_02", "top_01"]),
  saved: {
    look: {},
  },
  onChange: vi.fn(),
  onBack: vi.fn(),
})

const click = (element: Element) => act(() => (element as HTMLElement).click())

const button = (text: string) => [...document.querySelectorAll("button")].find((candidate) => candidate.textContent!.includes(text))!

const tabs = () => [...document.querySelectorAll<HTMLElement>('[role="tab"]')]

const tab = (text: string) => tabs().find((candidate) => candidate.textContent === text)!

/** The cards of the element chosen, on the right. */
const cards = () => [...document.querySelectorAll<HTMLElement>(".dressing-room__grid .ui-card")]

/** The cards of a slot, without its "Aucun" square. */
const pieces = () => cards().slice(1)

const names = () => cards().map((card) => card.querySelector(".ui-card__description")!.textContent)

describe("WardrobeScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const show = (changes: Partial<WardrobeScreenProps> = {}) => {
    rendered = renderElement(<WardrobeScreen {...props()} {...changes} />)
    return rendered
  }

  it("lists in a slot « Aucun », then the default piece first, then the owned ones, and never a piece the player does not own", () => {
    show()

    expect(names()).toEqual(["Aucun", "Casque tactique", "Casque SWAT"])
    expect(document.querySelector(".wardrobe__card--locked")).toBeNull()
    expect(document.querySelector(".wardrobe__price")).toBeNull()
    expect(cards()[1]!.getAttribute("aria-pressed")).toBe("true")
  })

  it("leaves out a collection where the player owns no piece, and lists the others", () => {
    show()
    click(tab("Ma tenue"))

    expect(names()).toEqual(["Royaume"])
    expect(document.querySelector(".outfit__rarity--held")).toBeNull()
    expect(tab("Ma tenue").getAttribute("aria-selected")).toBe("true")
    expect(document.querySelector(".ui-heading__subtitle")!.textContent).toBe("Ma tenue")
  })

  it("lists in a collection only the skins of which the player owns a piece, and puts on what they own of it", () => {
    const { onChange } = props()
    show({ owned: new Set(["helmet_01", "helmet_02", "top_01", "knights_helmet_01"]), onChange })
    click(tab("Ma tenue"))
    click(cards().find((entry) => entry.textContent!.includes("Chevaliers"))!)

    expect(names()).toEqual(["Chevalier"])
    expect(document.querySelector(".ui-heading__subtitle")!.textContent).toBe("Ma tenue · Chevaliers")
    click(cards()[0]!)
    // The piece they do not own gives way to the default of its slot: nothing is tried on.
    expect(onChange).toHaveBeenCalledWith({
      look: ownedLook({ helmet: "knights_helmet_01", top: "" }, new Set(["helmet_01", "helmet_02", "top_01", "knights_helmet_01"])),
    })
  })

  it("never draws under the pointer a piece the player does not own, nor the outfit they wear", async () => {
    const shown: Look[] = []
    const owned = new Set(["helmet_01", "helmet_02", "top_01", "knights_helmet_01"])
    show({
      owned,
      // The player wears the armour; only the helmets and the top are theirs.
      saved: {
        look: { helmet: "helmet_02", top: "top_01" },
      },
      createPreview: async () => ({
        show: async (look: Look) => void shown.push(look),
        turn: () => {},
        thumbnail: async () => "",
        dispose: () => {},
      }),
    })
    await act(async () => {})

    // A piece: alone over the bare body, as its files show it.
    await act(async () => pieces()[1]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })))
    expect(Object.entries(shown.at(-1)!).filter(([, piece]) => piece)).toEqual([["helmet", "helmet_02"]])

    // A skin: its card shows a whole soldier by his bust, and nothing live over it, so the pointer changes no picture.
    click(tab("Ma tenue"))
    await act(async () => {})
    expect(tab("Ma tenue").querySelector(".bui-tab__icon .ui-layers--bust")).not.toBeNull()
    expect(cards().every((card) => card.querySelector(".ui-layers--bust"))).toBe(true)
    expect(document.querySelectorAll(".dressing-room__grid canvas")).toHaveLength(0)
    shown.length = 0
    await act(async () => cards()[0]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })))
    expect(shown).toHaveLength(0)
  })

  it("puts an owned piece on, and asks before taking everything off: cancel changes nothing, confirm clears the look", () => {
    const { onChange } = props()
    show({ onChange })

    click(pieces()[0]!)
    expect(onChange).toHaveBeenLastCalledWith({
      look: { helmet: "helmet_01", top: "top_01" },
    })

    // The button stands under the list, after « Ma tenue », not in the panel.
    const reset = button("TOUT RETIRER")
    expect(reset.closest(".dressing-room")).not.toBeNull()
    expect(document.querySelector(".bui-content .dressing-room__take-all")).toBeNull()

    click(reset)
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("TOUT RETIRER ?")
    expect(dialog.textContent).toContain("il restera le soldat sans rien sur lui")
    click(button("ANNULER"))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    click(reset)
    click([...document.querySelectorAll('[role="dialog"] button')].find((entry) => entry.textContent === "TOUT RETIRER")!)
    expect(onChange).toHaveBeenLastCalledWith({
      look: { helmet: "", top: "" },
    })
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
})
