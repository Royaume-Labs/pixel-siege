// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"

const KEY = "pixel-siege:settings"
const VERSION_KEY = "pixel-siege:settings-version"

/** The module keeps what it read: a fresh copy sees the storage as it is now. */
const read = async () => {
  vi.resetModules()
  return (await import("@/engine/game/use-settings")).currentSettings()
}

describe("the settings kept in the browser", () => {
  beforeEach(() => window.localStorage.clear())

  it("reads a save born before the auto quality as auto: high was the default then, never a choice", async () => {
    const old = {
      ...DEFAULT_SETTINGS,
      display: { ...DEFAULT_SETTINGS.display, quality: "high" },
    }
    window.localStorage.setItem(KEY, JSON.stringify(old))

    expect((await read()).display.quality).toBe("auto")
    // The rest of the save stands.
    expect((await read()).display.fov).toBe(old.display.fov)
  })

  it("keeps a tier chosen since, and the auto quality", async () => {
    window.localStorage.setItem(VERSION_KEY, "2")
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        display: { ...DEFAULT_SETTINGS.display, quality: "high" },
      }),
    )
    expect((await read()).display.quality).toBe("high")

    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        display: { ...DEFAULT_SETTINGS.display, quality: "low" },
      }),
    )
    expect((await read()).display.quality).toBe("low")
  })

  it("tells the version of the settings once one is saved", async () => {
    vi.resetModules()
    const { currentSettings, saveSettings } = await import("@/engine/game/use-settings")

    const settings = {
      ...currentSettings(),
      display: { ...currentSettings().display, quality: "high" as const },
    }

    saveSettings(settings)

    expect(window.localStorage.getItem(VERSION_KEY)).toBe("2")
    // Kept in the page even where the storage would refuse it.
    expect(currentSettings().display.quality).toBe("high")
  })

  it("keeps the interface's part beside the game's settings, whichever side is saved", async () => {
    vi.resetModules()
    const store = await import("@/engine/game/use-settings")
    const wave = { x: 10, y: 20, scale: 1, bare: true, hidden: false }

    store.saveInterface({
      values: { "hud.preset": "full", "ui.plateOpacity": 50 },
      hudLayout: { wave },
      hudChosen: true,
    })
    // The game changes a setting of its own: a mute in a run.
    store.saveSettings({
      ...store.currentSettings(),
      audio: { ...store.currentSettings().audio, muted: true },
    })

    expect((await read()).audio.muted).toBe(true)
    vi.resetModules()
    expect((await import("@/engine/game/use-settings")).currentInterface()).toEqual({
      values: { "hud.preset": "full", "ui.plateOpacity": 50 },
      hudLayout: { wave },
      hudChosen: true,
    })
  })

  it("reads a save born before the interface's part as never set, and keeps of a broken part only what makes sense", async () => {
    window.localStorage.setItem(KEY, JSON.stringify(DEFAULT_SETTINGS))
    vi.resetModules()
    expect((await import("@/engine/game/use-settings")).currentInterface()).toEqual({
      values: {},
      hudLayout: {},
      hudChosen: false,
    })

    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        ui: {
          values: { "hud.preset": "full" },
          hudLayout: {
            wave: { x: "a" },
          },
          hudChosen: "yes",
        },
      }),
    )
    vi.resetModules()
    expect((await import("@/engine/game/use-settings")).currentInterface()).toEqual({
      values: { "hud.preset": "full" },
      hudLayout: {},
      hudChosen: false,
    })
  })
})
