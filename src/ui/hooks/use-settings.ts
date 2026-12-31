import { useSyncExternalStore } from "react"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import type { BindableAction, Bindings } from "@/shared/constants/controls"
import { DEFAULT_SETTINGS, SETTING_RANGES } from "@/shared/constants/settings"
import type { Settings } from "@/shared/types/settings"

const KEY = "pixel-siege:settings"
/** The shape of the settings saved, as a number: a save born before a change in it is read as of then. */
const VERSION_KEY = "pixel-siege:settings-version"
/** 2: the quality is auto by default, and read from the machine. */
const VERSION = 2
const listeners = new Set<() => void>()

/** Kept when the browser refuses to store. */
let text: string | null = null
let cache: {
  text: string
  settings: Settings
} | null = null

const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? text ?? ""
  } catch {
    return text ?? ""
  }
}

type Range = {
  min: number
  max: number
}

/** Numbers that must stay within a range, by setting name. */
const RANGES: Readonly<Record<string, Range>> = {
  ...SETTING_RANGES,
  screenShake: SETTING_RANGES.percent,
  master: SETTING_RANGES.percent,
  effects: SETTING_RANGES.percent,
  ambience: SETTING_RANGES.percent,
  music: SETTING_RANGES.percent,
  interface: SETTING_RANGES.percent,
  volume: SETTING_RANGES.percent,
  threshold: SETTING_RANGES.percent,
  opacity: SETTING_RANGES.percent,
  fontScale: SETTING_RANGES.scale,
}

const CHOICES: Readonly<Record<string, readonly string[]>> = {
  view: ["first", "third"],
  quality: ["auto", "high", "medium", "low"],
  crosshair: ["white", "green", "yellow", "cyan", "red", "none"],
  mode: ["push-to-talk", "voice-activity"],
}

/** Settings holding any text. */
const FREE_TEXT: ReadonlySet<string> = new Set(["microphone"])

/** The stored value when it is usable, the default otherwise. */
const pick = (name: string, stored: unknown, fallback: unknown) => {
  if (typeof stored !== typeof fallback) return fallback
  if (typeof stored === "number") {
    const range = RANGES[name]

    if (!Number.isFinite(stored)) return fallback

    return range ? Math.min(range.max, Math.max(range.min, stored)) : stored
  }
  if (typeof stored === "string" && !FREE_TEXT.has(name) && !CHOICES[name]?.includes(stored)) {
    return fallback
  }

  return stored
}

const parseBindings = (stored: unknown): Bindings => {
  const saved = (stored ?? {}) as Record<string, unknown>
  const taken = new Set(Object.values(saved).flatMap((codes) => (Array.isArray(codes) ? codes : [])))
  return Object.fromEntries(
    Object.entries(DEFAULT_BINDINGS).map(([action, codes]) => {
      const list = saved[action]

      if (action !== "pause" && Array.isArray(list)) {
        return [action, list.filter((code) => typeof code === "string")]
      }
      // An action added since the save does not steal a key already given.
      return [action, codes.filter((code) => !taken.has(code))]
    }),
  ) as Record<BindableAction, string[]>
}

export const parseSettings = (source: string): Settings => {
  let stored: Record<string, Record<string, unknown> | undefined> = {}

  try {
    stored = (JSON.parse(source) as typeof stored | null) ?? {}
  } catch {
    // Nothing saved yet, or unreadable: the defaults.
  }

  const settings = Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([section, defaults]) => [
      section,
      Object.fromEntries(
        Object.entries(defaults).map(([name, fallback]) => [
          name,
          name === "bindings"
            ? parseBindings(stored[section]?.[name])
            : pick(name, stored[section]?.[name], fallback),
        ]),
      ),
    ]),
  )
  return settings as unknown as Settings
}

/** The version told in this page, when the storage refuses to keep it. */
let told = 1

/** The version of the settings saved in this browser, 1 for a save born before any was told. */
const version = (): number => {
  try {
    return Math.max(told, Number(window.localStorage.getItem(VERSION_KEY)) || 1)
  } catch {
    return told
  }
}

/**
 * A save born before the auto quality says "high", the default then: it was
 * never a choice, and the machine is read again.
 */
const migrate = (settings: Settings) => {
  if (version() >= VERSION) return settings

  return {
    ...settings,
    display: { ...settings.display, quality: settings.display.quality === "high" ? "auto" : settings.display.quality },
  }
}

const snapshot = () => {
  const current = read()

  if (cache?.text !== current) {
    cache = { text: current, settings: migrate(parseSettings(current)) }
  }

  return cache.settings
}

export const saveSettings = (settings: Readonly<Settings>) => {
  text = JSON.stringify(settings)
  told = VERSION

  try {
    window.localStorage.setItem(KEY, text)
    window.localStorage.setItem(VERSION_KEY, String(VERSION))
  } catch {
    // Storage refused: the settings last as long as the page.
  }

  for (const listener of listeners) listener()
}

/** The latest settings, for callbacks outside React rendering. */
export const currentSettings = snapshot

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Settings of the player, kept in this browser. */
export const useSettings = () => {
  return [useSyncExternalStore(subscribe, snapshot), saveSettings] as const
}
