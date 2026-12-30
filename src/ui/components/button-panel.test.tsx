// @vitest-environment jsdom
import { expect, test } from "vitest"
import { ButtonPanel } from "@/ui/components/button-panel"
import { renderElement } from "@/ui/test-helpers/render-element"

test("the page of the tools shows the button of the game in every state, colour and size, alone and four together", () => {
  const rendered = renderElement(<ButtonPanel />)
  const panel = rendered.container.querySelector(".button-panel")!

  expect(panel.querySelector("h2")!.textContent).toBe("FORME DES BOUTONS")
  // Three colours, five states, two sizes, then one alone and four together.
  expect(panel.querySelectorAll(".ui-button")).toHaveLength(35)
  expect(panel.querySelectorAll(".button-panel__state")).toHaveLength(15)
  expect(panel.querySelectorAll(".ui-button--primary.is-pressed")).toHaveLength(2)
  expect(panel.querySelectorAll(".ui-button--secondary.is-hover")).toHaveLength(2)
  expect(panel.querySelectorAll(".ui-button--nav.is-focus")).toHaveLength(2)
  expect(panel.querySelectorAll(".ui-button--primary:disabled")).toHaveLength(2)
  expect(panel.querySelector(".button-panel__row")!.querySelectorAll(".ui-button")).toHaveLength(4)
  rendered.unmount()
})
