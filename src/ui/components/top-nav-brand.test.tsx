// @vitest-environment jsdom
import { existsSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { expect, test } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { TopNav } from "@/ui/components/top-nav"
import { GameLogo } from "@/ui/components/game-logo"

test("the brand of the navigation is the logo of the game, named in French when nothing else says it", () => {
  const way = renderElement(<TopNav onHome={() => {}} onSettings={() => {}} />)
  const logo = way.container.querySelector<HTMLImageElement>(".top-nav__logo")!

  expect(logo.getAttribute("src")).toBe("/assets/ui/brand/logo.png")
  // Inside the button « Accueil », the image is decorative.
  expect(logo.alt).toBe("")
  expect(way.container.querySelector('button[aria-label="Accueil"]')).not.toBeNull()
  expect(way.container.textContent).not.toContain("Siege")
  way.unmount()

  const bare = renderElement(<TopNav onSettings={() => {}} />)
  expect(bare.container.querySelector<HTMLImageElement>(".top-nav__logo")!.alt).toBe("Pixel Siege 3D")
  // No sprite beside the logo any more.
  expect(bare.container.querySelector(".top-nav__brand")!.children).toHaveLength(1)
  bare.unmount()

  const gate = renderElement(<GameLogo />)
  expect(gate.container.querySelector("img")!.alt).toBe("Pixel Siege 3D")
  expect(gate.container.querySelector("img")!.getAttribute("src")).toBe("/assets/ui/brand/logo-large.png")
  gate.unmount()
})

test("the favicon is the crown it always was: no icon of the logo was derived", () => {
  const publicDir = resolve(__dirname, "../../../public")
  const derived = readdirSync(resolve(publicDir, "assets/ui/brand")).sort()

  expect(derived).toEqual(["logo-large.png", "logo.png"])
  expect(existsSync(resolve(publicDir, "favicon.png"))).toBe(true)
})
