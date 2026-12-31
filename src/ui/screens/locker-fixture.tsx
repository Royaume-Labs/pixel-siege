// The page of the casier drawn with a showcase that is asked what it shows, and the ways into its screens; for the tests of the casier.
import { act } from "react"
import { afterEach, vi } from "vitest"
import type { ClassBlockProps } from "@/ui/components/class-block"
import { LockerScreen } from "@/ui/screens/locker-screen"
import { renderElement } from "@/ui/test-helpers/render-element"

// jsdom has no observer of sizes: one that says nothing, for the pager of the rows.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    disconnect() {}
  },
)

export const classes = (tunes: { damage?: number } = { damage: 2 }): ClassBlockProps["classes"] => [
  {
    slot: 1,
    name: "Assaut",
    main: { id: "smg", rarity: 2, tunes },
    side: {
      id: "pistol",
      rarity: 0,
      tunes: {},
    },
  },
  {
    slot: 2,
    name: "Éclaireur",
    main: {
      id: "rifle",
      rarity: 0,
      tunes: {},
    },
    side: {
      id: "compact-pistol",
      rarity: 0,
      tunes: {},
    },
  },
  null,
]

export const unlocked = ["pistol", "smg", "rifle", "compact-pistol", "shotgun"]
export const finishes = {
  owned: ["ember", "gold"],
  worn: "ember",
}

export const settle = () => act(async () => {})

export const escape = () => act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))

let rendered: ReturnType<typeof renderElement> | null = null

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

/** The page with a class, its weapons drawn by a showcase that is asked what it shows. */
export const mount = async (extra: Partial<Parameters<typeof LockerScreen>[0]> = {}, block: Partial<ClassBlockProps> = {}) => {
  const weapon = vi.fn(async (_id: string, _skin?: string) => {})
  const shoot = vi.fn()
  const zoomMuzzle = vi.fn()
  const both = vi.fn(async (_main: string, _mainSkin: string | undefined, _side: string, _sideSkin: string | undefined) => {})
  const turn = vi.fn()
  const showcase = vi.fn(async () => ({
    weapon,
    weapons: both,
    model: async () => {},
    attachment: async () => {},
    turn,
    pose: () => {},
    rest: () => {},
    shoot,
    focus: () => {},
    zoomMuzzle,
    dispose: () => {},
  }))
  const change = vi.fn()
  const prestige = vi.fn()
  const choose = vi.fn()
  const props: Parameters<typeof LockerScreen>[0] = {
    account: {
      currency: "roy",
      balance: 10000,
      owned: ["*:sakura", "smg:standard"],
      equipped: {},
    },
    createShowcase: showcase,
    onWear: () => {},
    onBack: () => {},
    finishes,
    classes: { level: 12, classes: classes(), classSlot: 1, unlocked, onChooseSlot: choose, onChangeWeapons: change, onPrestige: prestige, ...block },
    ...extra,
  }
  rendered = renderElement(<LockerScreen {...props} />)
  await settle()
  return { ...rendered, weapon, both, turn, shoot, zoomMuzzle, change, prestige, choose }
}

export const click = (element: Element) => act(() => (element as HTMLElement).click())

export const button = (text: string, root: ParentNode = document) => [...root.querySelectorAll("button")].find((entry) => entry.textContent!.startsWith(text))!

export const tiles = (root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(".ui-home-tile")]
/** What opens the tile: the tile itself when it is a way in, else the way in inside it. */
export const way = (tile: HTMLElement) => (tile.tagName === "BUTTON" ? tile : tile.querySelector<HTMLElement>(".ui-home-tile__way")!)

export const title = () => document.querySelector(".ui-heading__title")!.textContent

export const dialog = () => document.querySelector('[role="dialog"]')!

/** Opens the page of a weapon of the class in use. */
export const openWeapon = async (
  place: "main" | "side" = "main",
  extra: Partial<Parameters<typeof LockerScreen>[0]> = {},
  block: Partial<ClassBlockProps> = {},
) => {
  const shown = await mount(extra, block)

  const at = place === "main" ? 0 : 1
  click(way(tiles(shown.container)[0]!))
  click(way(tiles()[at]!))
  await settle()
  return shown
}

export const unmountLocker = () => {
  rendered?.unmount()
  rendered = null
}
