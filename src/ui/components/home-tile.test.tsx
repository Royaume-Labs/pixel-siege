// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { afterEach, expect, test, vi } from "vitest"
import { Button } from "@/ui/components/button"
import { HomeTile } from "@/ui/components/home-tile"
import { TextField } from "@/ui/components/text-field"
import { renderElement } from "@/ui/test-helpers/render-element"
import { MultiplayerScreen } from "@/ui/screens/multiplayer-screen"
import { ShopScreen } from "@/ui/screens/shop-screen"

const stylesheet = (name: string) => readFileSync(resolve(__dirname, `../styles/${name}`), "utf8")

/** The declarations of a rule, by its selector. */
const declarations = (css: string, selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ""

afterEach(() => vi.unstubAllGlobals())

test("the tile reads the tokens of the game, and nothing else, for its places and its gaps", () => {
  const tokens = declarations(stylesheet("global.css"), ":root")
  const tile = declarations(stylesheet("choices.css"), ".ui-home-tile")

  expect(tokens).toMatch(/--tile-pad:/)
  expect(tokens).toMatch(/--tile-gap:/)
  expect(tokens).toMatch(/--tile-title-gap:\s*var\(--heading-gap\)/)
  expect(tile).toMatch(/gap:\s*var\(--tile-gap\)/)
  expect(tile).toMatch(/padding:\s*var\(--tile-pad\)/)
  // Four sides alike: one padding, no side of its own.
  expect(tile).not.toMatch(/padding-(top|right|bottom|left)/)
  expect(declarations(stylesheet("choices.css"), ".ui-home-tile__head")).toMatch(/gap:\s*var\(--tile-title-gap\)/)
  expect(declarations(stylesheet("choices.css"), ".ui-home-tile__action")).toMatch(/margin-top:\s*auto/)
  // Never centred vertically: the content stacks from the top.
  expect(tile).not.toMatch(/justify-content/)
})

test("one ground for the whole tile: the card's own, none on the picture, the head or the content", () => {
  const css = stylesheet("choices.css")
  const rule = (selector: string) => declarations(css, selector)

  // The card's ground: the plate of the menus, read from the tokens, and nothing else over it.
  expect(rule(".ui-home-tile")).toMatch(/background:\s*var\(--plate\)/)
  expect(rule(".ui-home-tile")).toMatch(/backdrop-filter:\s*var\(--plate-blur\)/)
  expect(rule(".ui-home-tile")).not.toMatch(/gradient/)
  expect(declarations(stylesheet("menu.css"), ".menu-screen__column--page")).toMatch(/background:\s*var\(--plate\)/)

  for (const selector of [
    ".ui-home-tile__way",
    ".ui-home-tile__stage",
    ".ui-home-tile__head",
    ".ui-home-tile__content",
    ".ui-home-tile__title",
    ".ui-home-tile__description",
  ]) {
    expect(rule(selector).replace(/background:\s*none;/g, ""), selector).not.toMatch(/background/)
    expect(rule(selector), selector).not.toMatch(/gradient/)
  }
  // No band under the title, no seam: the picture is drawn over the card's ground.
  expect(css).not.toMatch(/\.ui-home-tile(__stage|__head|__way)::after/)
  // The whole tile lights under the pointer, by its hairline alone.
  expect(css).toMatch(
    /\.ui-home-tile--way:hover,\s*\.ui-home-tile--way:focus-visible,\s*\.ui-home-tile:has\(\.ui-home-tile__way:hover\)[^{]*\{[^}]*box-shadow:\s*var\(--tile-glow\)/,
  )
  expect(stylesheet("global.css")).toMatch(/--tile-glow:/)
})

test("a tile takes the height of its row: the picture has all the room above the title, the button stays at the bottom", () => {
  const css = stylesheet("choices.css")

  expect(declarations(css, ".ui-home-tile")).toMatch(/align-self:\s*stretch/)
  expect(declarations(css, ".ui-home-tile__stage")).toMatch(/flex:\s*1/)
  expect(declarations(css, ".ui-home-tile__stage")).toMatch(/min-height:\s*0/)
  expect(declarations(css, ".ui-home-tile__head")).toMatch(/flex:\s*none/)
  expect(declarations(css, ".ui-home-tile__action")).toMatch(/margin-top:\s*auto/)

  const rendered = renderElement(
    <div>
      <HomeTile
        title="WAY"
        description="Une ligne."
        button={{
          onClick: () => {},
        }}
        stage={<canvas />}
      />
      <HomeTile
        title="BOTH"
        description="Une ligne."
        button={{
          onClick: () => {},
        }}
        stage={<canvas />}
        action={<Button>CHANGER</Button>}
      />
      <HomeTile title="ACT" description="Une ligne." action={<Button>ALLER</Button>} />
    </div>,
  )
  const [way, both, act] = [...rendered.container.querySelectorAll(".ui-home-tile")]
  // A way in alone is the whole tile, a button.
  expect(way!.tagName).toBe("BUTTON")
  // A way in with a button of its own: the way in wraps the picture and the title, the button is its sibling.
  expect(both!.tagName).toBe("DIV")
  const inner = both!.querySelector(".ui-home-tile__way")!
  expect(inner.tagName).toBe("BUTTON")
  expect(inner.querySelector(".ui-home-tile__stage")).not.toBeNull()
  expect(inner.querySelector(".ui-home-tile__head")).not.toBeNull()
  expect(both!.querySelector(".ui-home-tile__action button")).not.toBeNull()
  expect(both!.querySelector(".ui-home-tile__way .ui-home-tile__action")).toBeNull()
  expect(both!.lastElementChild!.className).toContain("ui-home-tile__action")
  // No way in: the head comes first, the button last.
  expect(act!.firstElementChild!.className).toContain("ui-home-tile__head")
  expect(act!.lastElementChild!.className).toContain("ui-home-tile__action")
  rendered.unmount()
})

test("the two homes use the same tile: the same places for a tile with a radio and one with a field", () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        rooms: [],
      }),
    ),
  )

  const shop = renderElement(
    <ShopScreen
      weapons={{ account: null } as never}
      character={{ account: null } as never}
      crates={{} as never}
      createShowcase={async () =>
        ({
          dispose: () => {},
        }) as never
      }
      onBack={() => {}}
    />,
  )
  const multiplayer = renderElement(<MultiplayerScreen onHost={() => {}} onJoin={() => {}} onBack={() => {}} />)

  const tiles = (page: HTMLElement) => [...page.querySelectorAll(".ui-home-tile")]
  expect(tiles(shop.container)).toHaveLength(3)
  expect(tiles(multiplayer.container)).toHaveLength(3)
  expect(shop.container.querySelector(".ui-preview-tile")).toBeNull()

  // In every tile: the head (title, description) before the content, the action last, at the bottom.
  for (const tile of [...tiles(shop.container), ...tiles(multiplayer.container)]) {
    const head = tile.querySelector(".ui-home-tile__head")!
    expect(head.querySelector(".ui-home-tile__title")).not.toBeNull()
    expect(head.querySelector(".ui-home-tile__description")).not.toBeNull()
    const content = tile.querySelector(".ui-home-tile__content")
    if (content) expect(tile.innerHTML.indexOf("ui-home-tile__content")).toBeGreaterThan(tile.innerHTML.indexOf("ui-home-tile__head"))
    const action = tile.querySelector(".ui-home-tile__action")
    if (action) expect(action).toBe(tile.lastElementChild)
  }

  // The radio's legend is said, as a radio's must.
  expect(multiplayer.container.textContent).toContain("Visibilité de la partie")
  shop.unmount()
  multiplayer.unmount()
})

test("a tile with less content keeps the head where it is and leaves the room at the bottom", () => {
  const rendered = renderElement(
    <div>
      <HomeTile title="PEU" description="Une ligne." action={<Button>ALLER</Button>} />
      <HomeTile title="BEAUCOUP" description="Une ligne." action={<Button>ALLER</Button>}>
        <TextField label="Code" />
        <TextField label="Autre" />
      </HomeTile>
    </div>,
  )
  const [little, much] = [...rendered.container.querySelectorAll(".ui-home-tile")]

  // Same layout, same classes: the places are the tile's, not the content's.
  expect(little!.className).toBe(much!.className)
  expect(little!.firstElementChild!.className).toBe(much!.firstElementChild!.className)
  expect(little!.querySelector(".ui-home-tile__head")).not.toBeNull()
  expect(much!.querySelector(".ui-home-tile__head")).not.toBeNull()
  expect(little!.lastElementChild!.className).toContain("ui-home-tile__action")
  expect(much!.lastElementChild!.className).toContain("ui-home-tile__action")
  rendered.unmount()
})

test("every page has one spacing under its heading, and one between its title and its subtitle", () => {
  expect(declarations(stylesheet("ui.css"), ".ui-heading")).toMatch(/gap:\s*var\(--heading-gap\)/)
  expect(declarations(stylesheet("ui.css"), ".ui-page")).toMatch(/gap:\s*var\(--heading-space\)/)
  expect(declarations(stylesheet("menu.css"), ".menu-screen__column .ui-heading")).toMatch(/margin-bottom:\s*var\(--heading-space\)/)
  expect(declarations(stylesheet("menu.css"), ".menu-screen__column--page .ui-heading")).toMatch(/margin-bottom:\s*var\(--heading-space\)/)
})
