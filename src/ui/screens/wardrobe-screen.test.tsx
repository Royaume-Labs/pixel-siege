// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WardrobeScreen, type WardrobeScreenProps } from "@/ui/screens/wardrobe-screen"
import { ownedLook, WARDROBE_SLOTS } from "@/game/data/wardrobe"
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

const sources = (card: HTMLElement) => [...card.querySelectorAll("img")].map((image) => image.getAttribute("src"))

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

  it("lists the elements on the left, the slots then the outfits, each with its picture and the one chosen marked", () => {
    const { container } = show()

    expect(tabs().map((entry) => entry.textContent)).toEqual(["Casque", "Haut", "Ma tenue"])
    expect(tab("Casque").getAttribute("aria-selected")).toBe("true")
    expect(tab("Haut").getAttribute("aria-selected")).toBe("false")
    // The piece worn is the picture of its slot; the outfits, the soldier whole in his look.
    expect(tab("Casque").querySelectorAll(".bui-tab__icon img")).toHaveLength(2)
    expect(tab("Ma tenue").querySelectorAll(".bui-tab__icon img")).toHaveLength(1 + WARDROBE_SLOTS.length)
    expect(container.querySelectorAll(".bui-tab__icon .wardrobe__blank")).toHaveLength(0)
    // Three columns: the list, the stage, the choices.
    expect(container.querySelector(".wardrobe__stage canvas")).not.toBeNull()
    expect(container.querySelector(".bui-content .dressing-room__grid")).not.toBeNull()
  })

  it("shows an empty square for a slot worn bare", () => {
    show({
      saved: {
        look: { helmet: "" },
      },
    })

    expect(tab("Casque").querySelector(".bui-tab__icon .wardrobe__blank")).not.toBeNull()
    expect(tab("Casque").querySelectorAll("img")).toHaveLength(0)
    expect(pieces().map((card) => card.getAttribute("aria-pressed"))).toEqual(["false", "false"])
    expect(cards()[0]!.getAttribute("aria-pressed")).toBe("true")
  })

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

  it("comes back from a collection to its list by Escape, and from the list to the home", () => {
    const { onBack } = props()
    show({ owned: new Set(["helmet_01", "helmet_02", "top_01", "knights_helmet_01"]), onBack })
    click(tab("Ma tenue"))
    click(cards()[1]!)
    const escape = () => act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))

    escape()
    expect(names()).toEqual(["Royaume", "Chevaliers"])
    expect(onBack).not.toHaveBeenCalled()
    escape()
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("tries an owned piece on under the pointer, on one canvas laid over its card", async () => {
    const showSkin = vi.fn(async () => {})
    show({
      createPreview: async () => ({
        show: showSkin,
        turn: () => {},
        thumbnail: async () => "",
        dispose: () => {},
      }),
    })
    await act(async () => {})
    const live = document.querySelector<HTMLCanvasElement>(".list-live")!

    expect(document.querySelectorAll("canvas")).toHaveLength(2)
    expect(live.className).toContain("list-live--away")

    await act(async () => pieces()[1]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })))
    expect(showSkin).toHaveBeenCalledWith({
      helmet: "helmet_02",
      top: "",
      ...Object.fromEntries(WARDROBE_SLOTS.filter((slot) => slot !== "helmet" && slot !== "top").map((slot) => [slot, ""])),
    })
    expect(live.style.visibility).toBe("visible")
    // In the square of the picture, which gives way: never over the name.
    expect(live.style.width).toBe(live.style.height)
    expect(pieces()[1]!.hasAttribute("data-live")).toBe(true)

    await act(async () => pieces()[1]!.dispatchEvent(new PointerEvent("pointerout", { bubbles: true })))
    expect(live.className).toContain("list-live--away")
    expect(pieces()[1]!.hasAttribute("data-live")).toBe(false)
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

  it("frames the stage and the cards on the slot chosen, and the whole soldier for the outfits", async () => {
    const focused: (string | null)[] = []
    show({
      createPreview: async () => ({
        show: async () => {},
        turn: () => {},
        focus: (slot: string | null) => void focused.push(slot),
        thumbnail: async () => "",
        dispose: () => {},
      }),
    })
    await act(async () => {})
    expect(focused).toEqual(["helmet"])

    // « Aucun »: the body framed on the slot; a piece: its close-up over that body, the whole soldier if the close-up is missing.
    expect(sources(cards()[0]!)).toEqual([expect.stringContaining("body-helmet.png")])
    expect(sources(pieces()[1]!)).toEqual([
      expect.stringContaining("body-helmet.png"),
      expect.stringContaining("closeup-helmet_02.png"),
    ])
    expect(tab("Casque").querySelector(".bui-tab__icon img:nth-child(2)")!.getAttribute("src")).toContain("closeup-helmet_01.png")

    click(tab("Haut"))
    expect(focused.at(-1)).toBe("top")
    click(tab("Ma tenue"))
    expect(focused.at(-1)).toBeNull()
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

  it("follows the look saved: the piece of a slot worn on the list and outlined among the choices", () => {
    show({
      saved: {
        look: { helmet: "helmet_02" },
      },
    })

    expect(pieces().map((card) => card.getAttribute("aria-pressed"))).toEqual(["false", "true"])
    expect(tab("Casque").querySelector(".bui-tab__icon img:nth-child(2)")!.getAttribute("src")).toContain("helmet_02")
  })
})
