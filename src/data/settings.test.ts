import { describe, expect, it } from "vitest"
import { DEFAULT_SETTINGS as GAME_DEFAULTS, SETTING_CHOICES, SETTING_RANGES } from "@/shared/constants/settings"
import type { RangeSetting } from "@/types/settings"
import {
  ALL_SETTINGS,
  DEFAULT_SETTINGS,
  KEY_LAYOUTS,
  PRESET_FIELDS,
  QUALITY_PRESETS,
  SETTINGS_CATEGORIES,
  categoryOf,
  choiceOf,
  follows,
  settingsOfCategory,
  valued,
  valueOf,
} from "@/data/settings"

/** The settings whose default, bounds or words are the game's, read by the bridge from one to the other. */
const BINDINGS: readonly string[] = [
  "keys.drop",
  "keys.grenade",
  "keys.medkit",
  "keys.nextWeapon",
  "keys.weapon1",
  "keys.weapon2",
  "keys.chat",
  "keys.talk",
  "keys.voice",
  "keys.players",
  "keys.view",
  "keys.audio",
  "keys.nightVision",
  "keys.check",
  "keys.taunt",
  "keys.pause",
]

const settingOf = (id: string) => valued(id)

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
        expect((setting.default - setting.min) / setting.step, setting.id).toBeCloseTo(Math.round((setting.default - setting.min) / setting.step))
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
    expect(valueOf({}, "volume.master")).toBe(GAME_DEFAULTS.audio.master)
    expect(valueOf({ "volume.master": 35 }, "volume.master")).toBe(35)
  })
})

describe("what the catalogue takes from the game", () => {
  it("lets the game read the machine for the quality of the textures, as its first word", () => {
    const textures = settingOf("render.textures")
    expect(textures.kind).toBe("choice")
    if (textures.kind !== "choice") return
    expect(DEFAULT_SETTINGS["render.textures"]).toBe(GAME_DEFAULTS.display.quality)
    expect(textures.options[0]).toEqual({ value: "auto", label: "Automatique" })
    expect(textures.options.map(({ value }) => value).sort()).toEqual([...SETTING_CHOICES.quality].sort())
    expect(textures.hint).toMatch(/le jeu lit la machine/)
    expect(textures.hint).toContain("Les textures hautes sont plus belles et plus lourdes à charger.")
  })

  it("start every toggle the game holds as the game starts it", () => {
    expect(DEFAULT_SETTINGS["display.fullscreen"]).toBe(GAME_DEFAULTS.display.fullscreen)
    expect(DEFAULT_SETTINGS["hud.fps"]).toBe(GAME_DEFAULTS.display.showFps)
    expect(DEFAULT_SETTINGS["feedback.screenShake"]).toBe(GAME_DEFAULTS.display.screenShake > 0)
    expect(DEFAULT_SETTINGS["mouse.invertY"]).toBe(GAME_DEFAULTS.controls.invertY)
    expect(DEFAULT_SETTINGS["a11y.holdToAim"]).toBe(!GAME_DEFAULTS.controls.toggleAim)
    expect(DEFAULT_SETTINGS["ui.compass"]).toBe(GAME_DEFAULTS.hud.compass)
    expect(choiceOf(DEFAULT_SETTINGS, "a11y.crosshairColor")).toBe(GAME_DEFAULTS.hud.crosshair)
  })

  it("give the ranges of the game to the settings the game holds", () => {
    const ranged = (id: string): RangeSetting => {
      const setting = settingOf(id)
      if (setting.kind !== "range") throw new Error(`The setting ${id} is no range`)
      return setting
    }
    const { fov, sensitivity, aimSensitivity } = SETTING_RANGES
    expect(ranged("render.fov")).toMatchObject({ default: GAME_DEFAULTS.display.fov, min: fov.min, max: fov.max, step: fov.step })
    expect(ranged("mouse.sensitivity")).toMatchObject({
      default: GAME_DEFAULTS.controls.sensitivity,
      min: sensitivity.min,
      max: sensitivity.max,
      step: sensitivity.step,
    })
    expect(ranged("mouse.adsSensitivity")).toMatchObject({
      default: GAME_DEFAULTS.controls.aimSensitivity,
      min: aimSensitivity.min,
      max: aimSensitivity.max,
      step: aimSensitivity.step,
    })
    for (const [id, volume, name] of [
      ["volume.master", GAME_DEFAULTS.audio.master, "master"],
      ["volume.music", GAME_DEFAULTS.audio.music, "music"],
      ["volume.effects", GAME_DEFAULTS.audio.effects, "effects"],
      ["volume.voice", GAME_DEFAULTS.voice.volume, "volume"],
    ] as const) {
      expect(ranged(id), id).toMatchObject({ default: volume, min: SETTING_RANGES[name].min, max: SETTING_RANGES[name].max, step: SETTING_RANGES[name].step })
    }
    expect(ranged("mouse.sensitivity").format(1.5)).toBe("1,5")
  })

  it("offer frame rates the game can hold, and start with no limit as it does", () => {
    const cap = settingOf("display.fpsCap")
    expect(cap.kind).toBe("choice")
    if (cap.kind !== "choice") return
    const { min, max, step } = SETTING_RANGES.maxFps
    expect(DEFAULT_SETTINGS["display.fpsCap"]).toBe(String(GAME_DEFAULTS.display.maxFps))
    for (const { value } of cap.options) {
      expect(Number(value), value).toBeGreaterThanOrEqual(min)
      expect(Number(value), value).toBeLessThanOrEqual(max)
      expect((Number(value) - min) % step, value).toBe(0)
    }
  })

  it("start the voice chat as the game does: off, or on the mode it holds", () => {
    expect(GAME_DEFAULTS.voice.enabled).toBe(false)
    expect(DEFAULT_SETTINGS["voice.chat"]).toBe("off")
  })

  it("bind every action the bridge reads, once each, with its keys as an AZERTY keyboard prints them", () => {
    const expected: Readonly<Record<string, readonly string[]>> = {
      "keys.drop": ["G"],
      "keys.grenade": ["A"],
      "keys.medkit": ["X"],
      "keys.nextWeapon": ["W"],
      "keys.weapon1": ["1"],
      "keys.weapon2": ["2"],
      "keys.chat": ["T"],
      "keys.talk": ["B"],
      "keys.voice": ["N"],
      "keys.players": ["Tab"],
      "keys.view": ["V"],
      "keys.audio": [","],
      "keys.nightVision": ["L"],
      "keys.check": ["H"],
      "keys.taunt": ["J"],
      "keys.pause": ["P"],
    }
    for (const id of BINDINGS) {
      const setting = settingOf(id)
      expect(setting.kind, id).toBe("keys")
      expect(setting.default, id).toEqual(expected[id])
    }
    expect(ALL_SETTINGS.filter((setting) => setting.id.startsWith("keys.") && setting.kind === "keys")).toHaveLength(28)
  })
})

describe("the presets of the interface", () => {
  it("give a quality preset the lines of the rendering, and the highest one the defaults but the quality, which the game sets", () => {
    for (const [name, preset] of Object.entries(QUALITY_PRESETS)) {
      expect(Object.keys(preset).sort(), name).toEqual([...PRESET_FIELDS].sort())
      for (const [id, value] of Object.entries(preset)) {
        const setting = settingOf(id)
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
    for (const [id, value] of Object.entries(QUALITY_PRESETS.high ?? {})) {
      if (id !== "render.textures") expect(value, id).toBe(DEFAULT_SETTINGS[id])
    }
    expect(QUALITY_PRESETS.high?.["render.textures"]).toBe("high")
    expect(DEFAULT_SETTINGS["graphics.preset"]).toBe("high")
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
