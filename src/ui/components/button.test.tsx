// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { expect, test } from "vitest"
import { Button } from "@/ui/components/button"
import { renderElement } from "@/ui/test-helpers/render-element"

const ui = readFileSync(resolve(__dirname, "../styles/ui.css"), "utf8")
/** The declarations of a rule, by its selector. */
const rule = (selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^{]*\\{([^}]*)\\}`).exec(ui)?.[1] ?? ""
/** The declarations of a rule whose selector matches a pattern. */
const loose = (selector: RegExp) => new RegExp(`${selector.source}[^{]*\\{([^}]*)\\}`).exec(ui)?.[1] ?? ""

const pressed = () => loose(/\.ui-button:is\(\s*:active,\s*\.is-pressed,?\s*\)/)

test("the button of the game is a block with hard edges: no cut corner, a lit top-left, a dark bottom-right, a base", () => {
  const button = rule(".ui-button")

  expect(ui).not.toMatch(/\.ui-button[^{]*\{[^}]*clip-path:\s*polygon/)
  expect(button).toMatch(
    /box-shadow:\s*inset calc\(1 \* var\(--ui-unit\)\) calc\(1 \* var\(--ui-unit\)\) 0 var\(--edge-light\),\s*inset calc\(-1 \* var\(--ui-unit\)\) calc\(-1 \* var\(--ui-unit\)\) 0 var\(--edge-dark\),\s*0 calc\(2 \* var\(--ui-unit\)\) 0 var\(--edge-dark\)/,
  )
  expect(button).not.toMatch(/border-radius/)
  // Pressed: sunk, the light inverted.
  expect(pressed()).toMatch(/translateY\(calc\(2 \* var\(--ui-unit\)\)\)/)
  expect(pressed()).toMatch(
    /inset calc\(1 \* var\(--ui-unit\)\) calc\(1 \* var\(--ui-unit\)\) 0 var\(--edge-dark\),\s*inset calc\(-1 \* var\(--ui-unit\)\) calc\(-1 \* var\(--ui-unit\)\) 0 var\(--edge-light\)/,
  )
  // No corner to cut anywhere, no token for it left.
  expect(ui).not.toMatch(/--cut/)
})

test("the button takes its variants, sizes and states, and forces them for the page of the tools", () => {
  const rendered = renderElement(
    <>
      <Button variant="primary">JOUER</Button>
      <Button size="small" className="is-pressed">
        JOUER
      </Button>
      <Button disabled>JOUER</Button>
    </>,
  )
  const [primary, small, disabled] = [...rendered.container.querySelectorAll<HTMLButtonElement>("button")]

  expect(primary!.className).toBe("ui-button ui-button--primary")
  expect(primary!.type).toBe("button")
  expect(small!.className).toContain("ui-button--small")
  expect(small!.className).toContain("is-pressed")
  expect(disabled!.disabled).toBe(true)
  rendered.unmount()

  for (const forced of ["is-hover", "is-pressed", "is-focus", "is-disabled"]) {
    const shown = ui.includes(`.${forced}`) || new RegExp(`:is\\([^)]*\\.${forced}`).test(ui)
    expect(shown, forced).toBe(true)
  }
})
