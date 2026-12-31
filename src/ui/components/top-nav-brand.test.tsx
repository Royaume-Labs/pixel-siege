import { existsSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { expect, test } from "vitest"

test("the favicon is the crown it always was: no icon of the logo was derived", () => {
  const publicDir = resolve(__dirname, "../../../public")
  const derived = readdirSync(resolve(publicDir, "assets/ui/brand")).sort()

  expect(derived).toEqual(["logo-large.png", "logo.png"])
  expect(existsSync(resolve(publicDir, "favicon.png"))).toBe(true)
})
