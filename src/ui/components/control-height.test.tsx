// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { expect, test } from "vitest"
import { Button } from "@/ui/components/button"
import { TextField } from "@/ui/components/text-field"
import { renderElement } from "@/ui/test-helpers/render-element"

const stylesheet = (name: string) => readFileSync(resolve(__dirname, `../styles/${name}`), "utf8")

/** The declarations of a rule, by its selector. */
const declarations = (css: string, selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ""

test("a button of the default size and a field share one height, the control height of the game", () => {
  const rendered = renderElement(
    <>
      <Button>REPRENDRE</Button>
      <TextField label="Code" />
    </>,
  )
  expect(rendered.container.querySelector(".ui-button")).not.toBeNull()
  expect(rendered.container.querySelector(".ui-field__input")).not.toBeNull()
  rendered.unmount()

  // The one height lives in the tokens; the controls read it, none of them its own.
  const tokens = declarations(stylesheet("global.css"), ":root")
  expect(tokens).toMatch(/--control-height:\s*calc\(44 \* var\(--ui-unit\)\)/)

  const button = declarations(stylesheet("ui.css"), ".ui-button")
  expect(button).toMatch(/min-height:\s*var\(--control-height\)/)
  expect(declarations(stylesheet("ui.css"), ".ui-button--primary")).not.toMatch(/min-height/)
  expect(declarations(stylesheet("choices.css"), ".ui-field__input")).toMatch(/height:\s*var\(--control-height\)/)
  expect(declarations(stylesheet("base-ui.css"), ".bui-control")).toMatch(/height:\s*var\(--control-height\)/)

  // The small button keeps its own height: it is the exception beside a field.
  expect(declarations(stylesheet("ui.css"), ".ui-button--small")).toMatch(/min-height:\s*calc\(32 \* var\(--ui-unit\)\)/)
})
