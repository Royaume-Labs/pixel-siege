// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { beforeEach, expect, test, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { DEFAULT_SETTINGS as CATALOGUE } from "@/data/settings"
import { currentInterface, currentSettings } from "@/engine/game/use-settings"
import { useCatalogueSettings } from "@/app/providers/catalogue-settings"

beforeEach(() => window.localStorage.clear())

const mount = async () => {
  let latest: ReturnType<typeof useCatalogueSettings> | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useCatalogueSettings()
    return null
  }
  const show = () => act(async () => root.render(createElement(Probe)))
  await show()

  return {
    get: () => latest!,
    show,
    /** What the player does, as the page takes it. */
    do: (what: () => void) => act(async () => what()),
    unmount: () => act(() => root.unmount()),
  }
}

test("a setting the game honours goes into its settings, another stays in the catalogue", async () => {
  const hook = await mount()
  // The game's word first: the catalogue reads what it holds.
  expect(hook.get().settings["render.fov"]).toBe(DEFAULT_SETTINGS.display.fov)
  expect(hook.get().settings["keys.interact"]).toEqual(["F"])

  await hook.do(() => hook.get().setSetting("render.fov", 90))
  expect(currentSettings().display.fov).toBe(90)
  expect(currentInterface().values["render.fov"]).toBeUndefined()

  await hook.do(() => hook.get().setSetting("keys.interact", ["E"]))
  expect(currentSettings().controls.bindings.interact).toEqual(["KeyE"])

  await hook.do(() => hook.get().setSetting("ui.plateOpacity", 50))
  expect(currentInterface().values["ui.plateOpacity"]).toBe(50)
  expect(currentSettings().display.fov).toBe(90)

  hook.unmount()
})

test("a preset sets its lines into the game, and a line set by hand leaves the preset", async () => {
  const hook = await mount()

  await hook.do(() => hook.get().setSetting("graphics.preset", "low"))
  expect(hook.get().settings["graphics.preset"]).toBe("low")
  expect(currentSettings().display.quality).toBe("low")

  await hook.do(() => hook.get().setSetting("render.shadows", "high"))
  expect(hook.get().settings["graphics.preset"]).toBe("custom")

  // The game decides a word it does not hold: the quality stays what the game can.
  await hook.do(() => hook.get().setSetting("render.textures", "ultra"))
  expect(currentSettings().display.quality).toBe("auto")

  hook.unmount()
})

test("the disposition of the HUD is kept beside the settings: a zone placed, the question answered", async () => {
  const hook = await mount()
  const wave = { x: 10, y: 20, scale: 1.5, bare: true, hidden: false }

  await hook.do(() => hook.get().placeHud("wave", wave))
  expect(hook.get().hudLayout.wave).toEqual(wave)

  await hook.do(() => hook.get().chooseHud("minimal"))
  expect(hook.get().hudChosen).toBe(true)
  expect(hook.get().settings["hud.preset"]).toBe("minimal")
  expect(hook.get().hudLayout.wave).toEqual(wave)

  await hook.do(() => hook.get().resetHud())
  expect(hook.get().hudLayout).toEqual({})

  // Back to the defaults: the keys to what the game binds, the rest to the catalogue.
  await hook.do(() => hook.get().resetSettings("controls"))
  expect(hook.get().settings["keys.interact"]).toEqual(["F"])
  expect(hook.get().settings["keys.grenade"]).toEqual(["A"])
  expect(hook.get().settings["mouse.invertY"]).toBe(CATALOGUE["mouse.invertY"])

  hook.unmount()
})
