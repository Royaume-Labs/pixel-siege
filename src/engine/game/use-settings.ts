import { useMemo, useSyncExternalStore } from "react"
import { DEFAULT_BINDINGS, type BindableAction, type Bindings } from "@/shared/constants/controls"
import { DEFAULT_SETTINGS, SETTING_CHOICES, SETTING_RANGES, type SettingRange } from "@/shared/constants/settings"
import type { Settings } from "@/shared/types/settings"
import type { HudLayout, HudPlaced } from "@/types/hud"
import type { SettingValue } from "@/types/settings"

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

/** Numbers that must stay within a range, by setting name. */
const RANGES: Readonly<Record<string, SettingRange>> = SETTING_RANGES
/** The words a setting may hold, by setting name. */
const CHOICES: Readonly<Record<string, readonly string[]>> = SETTING_CHOICES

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

/** What the interface keeps in the record beside the game's settings: what its catalogue names and the game holds no part of, and where the player left the zones of their HUD. */
export interface InterfaceSettings {
  /** By id of the catalogue's settings; a setting left out holds the catalogue's default, or what the game holds. */
  values: Readonly<Record<string, SettingValue>>
  hudLayout: HudLayout
  /** Whether the player chose a disposition of the HUD: asked once, at the first launch. */
  hudChosen: boolean
}

const isValue = (value: unknown): value is SettingValue =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean" ||
  (Array.isArray(value) && value.every((key) => typeof key === "string"))

const isPlaced = (value: unknown): value is HudPlaced => {
  if (!value || typeof value !== "object") return false
  const { x, y, scale, bare, hidden } = value as Partial<HudPlaced>

  return [x, y, scale].every((figure) => Number.isFinite(figure)) && typeof bare === "boolean" && typeof hidden === "boolean"
}

/** The interface's part of the record; a part left out, or unreadable, is as never set. */
export const parseInterface = (source: string): InterfaceSettings => {
  let saved: unknown = {}

  try {
    saved = (JSON.parse(source) as Record<string, unknown> | null)?.ui
  } catch {
    // Unreadable: as never set.
  }

  const kept = (saved && typeof saved === "object" ? saved : {}) as Partial<InterfaceSettings>

  return {
    values: Object.fromEntries(Object.entries(kept.values ?? {}).filter(([, value]) => isValue(value))),
    hudLayout: Object.fromEntries(Object.entries(kept.hudLayout ?? {}).filter(([, placed]) => isPlaced(placed))) as HudLayout,
    hudChosen: kept.hudChosen === true,
  }
}

/** The version told in this page, when the storage refuses to keep it. */
let told = 1

/** The version of the settings saved in this browser, 1 for a save born before any was told. */
const version = () => {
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

/** Writes the whole record: the game's settings and the interface's part, in one place. */
const write = (settings: Readonly<Settings>, ui: InterfaceSettings) => {
  text = JSON.stringify({ ...settings, ui })
  told = VERSION

  try {
    window.localStorage.setItem(KEY, text)
    window.localStorage.setItem(VERSION_KEY, String(VERSION))
  } catch {
    // Storage refused: the settings last as long as the page.
  }

  for (const listener of listeners) listener()
}

export const saveSettings = (settings: Readonly<Settings>) => write(settings, parseInterface(read()))

/** Keeps the interface's part; the game's settings stay as they are. */
export const saveInterface = (ui: InterfaceSettings) => write(snapshot(), ui)

/** The interface's part as it stands, for callbacks outside React rendering. */
export const currentInterface = (): InterfaceSettings => parseInterface(read())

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

/** The interface's part of the settings, kept in the same record as the game's. */
export const useInterfaceSettings = () => {
  const source = useSyncExternalStore(subscribe, read)
  return useMemo(() => parseInterface(source), [source])
}
