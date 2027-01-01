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
})
