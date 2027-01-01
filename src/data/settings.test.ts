import { describe, expect, it } from "vitest"
import {
  ALL_SETTINGS,
  DEFAULT_SETTINGS,
  KEY_LAYOUTS,
  PRESET_FIELDS,
  QUALITY_PRESETS,
  SETTINGS_CATEGORIES,
  categoryOf,
  follows,
  settingsOfCategory,
  valued,
  valueOf,
} from "@/data/settings"

describe("the settings of the game", () => {
  it("are named once each", () => {
    const ids = ALL_SETTINGS.map((setting) => setting.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("hold by default a value they accept", () => {
    for (const setting of ALL_SETTINGS) {
      if (setting.kind === "reset") continue
      if (setting.kind === "toggle") expect(typeof setting.default, setting.id).toBe("boolean")
      if (setting.kind === "keys") expect(setting.default.length, setting.id).toBeGreaterThan(0)
      if (setting.kind === "choice")
        expect(
          setting.options.map((option) => option.value),
          setting.id,
        ).toContain(setting.default)
      if (setting.kind === "range") {
        expect(setting.default, setting.id).toBeGreaterThanOrEqual(setting.min)
        expect(setting.default, setting.id).toBeLessThanOrEqual(setting.max)
        expect((setting.default - setting.min) % setting.step, setting.id).toBe(0)
        expect(setting.format(setting.default), setting.id).not.toBe("")
      }
    }
  })

  it("are all reached through a category", () => {
    const byCategory = SETTINGS_CATEGORIES.flatMap((category) => settingsOfCategory(category.id))
    expect(byCategory.map((setting) => setting.id).sort()).toEqual(ALL_SETTINGS.map((setting) => setting.id).sort())
    expect(categoryOf("nowhere")).toBeNull()
  })

  it("have their defaults written once, and only for those that hold a value", () => {
    expect(Object.keys(DEFAULT_SETTINGS).sort()).toEqual(
      ALL_SETTINGS.filter((setting) => setting.kind !== "reset")
        .map((setting) => setting.id)
        .sort(),
    )
    expect(() => valued("progress.reset")).toThrow()
  })

  it("read what a profile saved before a setting existed", () => {
    expect(valueOf({}, "volume.master")).toBe(80)
    expect(valueOf({ "volume.master": 35 }, "volume.master")).toBe(35)
  })

  it("give a quality preset the lines of the rendering, and the highest one the defaults", () => {
    for (const [name, preset] of Object.entries(QUALITY_PRESETS)) {
      expect(Object.keys(preset).sort(), name).toEqual([...PRESET_FIELDS].sort())
      for (const [id, value] of Object.entries(preset)) {
        const setting = valued(id)
        expect(
          categoryOf("graphics")?.sections.some((section) => section.settings.some((entry) => entry.id === id)),
          id,
        ).toBe(true)
        if (setting.kind === "choice")
          expect(
            setting.options.map((option) => option.value),
            `${name} ${id}`,
          ).toContain(value)
        if (setting.kind === "toggle") expect(typeof value, `${name} ${id}`).toBe("boolean")
        if (setting.kind === "range") expect(value, `${name} ${id}`).toBeGreaterThanOrEqual(setting.min)
      }
    }
    for (const [id, value] of Object.entries(QUALITY_PRESETS.high!)) expect(value, id).toBe(DEFAULT_SETTINGS[id])
    expect(Object.keys(QUALITY_PRESETS).some((name) => name === "custom")).toBe(false)
  })

  it("place the four keys of movement on every layout of keyboard, never twice on the same key", () => {
    const movement = ["keys.forward", "keys.back", "keys.left", "keys.right"]
    for (const [name, layout] of Object.entries(KEY_LAYOUTS)) {
      expect(Object.keys(layout).sort(), name).toEqual([...movement].sort())
      expect(new Set(Object.values(layout).map((value) => JSON.stringify(value))).size, name).toBe(movement.length)
    }
  })

  it("know what a setting sets besides itself", () => {
    expect(follows("graphics.preset", "low")).toEqual(QUALITY_PRESETS.low)
    expect(follows("keys.layout", "arrows")).toEqual(KEY_LAYOUTS.arrows)
    expect(follows("graphics.preset", "custom")).toBeNull()
    expect(follows("volume.master", 20)).toBeNull()
  })
})
