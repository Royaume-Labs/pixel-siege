import { useMemo } from "react"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import type { SettingValue, Settings as Catalogue } from "@/types/settings"
import type { HudPlaced, HudZone } from "@/types/hud"
import { DEFAULT_SETTINGS, follows, PRESET_FIELDS, settingsOfCategory } from "@/data/settings"
import { currentInterface, currentSettings, saveInterface, saveSettings, useInterfaceSettings, useSettings } from "@/engine/game/use-settings"
import { fromGame, isBridged, KEY_OF, keyNameOf, withSetting } from "@/engine/game/settings-bridge"

/*
 * The settings of the catalogue as the player reads and writes them: what
 * the game honours is read from the game and written into it, one setting at
 * a time; the rest, and the zones of the HUD, stay in the same record.
 */

const differs = (one: unknown, other: unknown) => (Array.isArray(one) || Array.isArray(other) ? JSON.stringify(one) !== JSON.stringify(other) : one !== other)

/** The catalogue as it stands, outside a render. */
const standing = (): Catalogue => ({ ...DEFAULT_SETTINGS, ...currentInterface().values, ...fromGame(currentSettings()) })

/** Writes what changed of the catalogue into the record: a setting the game honours goes into the game's settings, another stays in the catalogue's. */
const apply = (next: Catalogue) => {
  const before = standing()
  const changed = Object.keys(next).filter((id) => differs(next[id], before[id]))
  const was = currentSettings()
  let game = was

  for (const id of changed) if (isBridged(id)) game = withSetting(game, id, next[id] ?? "", next)
  if (game !== was) saveSettings(game)

  const own = changed.filter((id) => !isBridged(id))
  const ui = currentInterface()
  if (own.length) saveInterface({ ...ui, values: { ...ui.values, ...Object.fromEntries(own.map((id) => [id, next[id]])) } })
}

/** The keys of a line of the catalogue back to what the game binds by default, named as the disposition prints them. */
const defaultKeys = (id: string, disposition: string) => {
  const action = KEY_OF[id]

  return action ? [...DEFAULT_BINDINGS[action].map((code) => keyNameOf(code, disposition))] : null
}

export const useCatalogueSettings = () => {
  const [game] = useSettings()
  const ui = useInterfaceSettings()
  // The game's word first: a setting it honours reads as it holds it, the catalogue's defaults fill the rest.
  const settings = useMemo<Catalogue>(() => ({ ...DEFAULT_SETTINGS, ...ui.values, ...fromGame(game) }), [game, ui.values])

  /** Writes a setting; a preset sets its lines, a disposition its keys, and a line set by hand leaves the preset. */
  const setSetting = (id: string, value: SettingValue) => {
    const next = { ...standing(), [id]: value, ...(follows(id, value) ?? {}) }

    // A line of the rendering set by hand leaves the preset it stood in.
    if (PRESET_FIELDS.includes(id) && !follows(id, value)) next["graphics.preset"] = "custom"
    apply(next)
  }

  /** Puts every setting of a category back to what it holds by default. */
  const resetSettings = (category: string) => {
    const next = { ...standing() }
    const disposition = String(next["keys.layout"])

    for (const setting of settingsOfCategory(category)) {
      if (setting.kind === "reset") continue
      next[setting.id] = defaultKeys(setting.id, disposition) ?? setting.default
    }
    apply(next)
  }

  /** Puts a zone of the HUD where the player left it, or back where the interface places it; `null` for a zone left out. */
  const placeHud = (zone: HudZone, placed: HudPlaced | null) => {
    const hudLayout: Partial<Record<HudZone, HudPlaced>> = { ...currentInterface().hudLayout }
    if (placed === null) delete hudLayout[zone]
    else hudLayout[zone] = placed
    saveInterface({ ...currentInterface(), hudLayout })
  }

  return {
    settings,
    setSetting,
    resetSettings,
    hudLayout: ui.hudLayout,
    hudChosen: ui.hudChosen,
    placeHud,
    /** Puts every zone of the HUD back where the interface places it. */
    resetHud: () => saveInterface({ ...currentInterface(), hudLayout: {} }),
    /** Chooses a disposition of the HUD at the first launch: the preset of the settings, and the question answered. */
    chooseHud: (preset: string) => saveInterface({ ...currentInterface(), hudChosen: true, values: { ...currentInterface().values, "hud.preset": preset } }),
  }
}

export type CatalogueSettings = ReturnType<typeof useCatalogueSettings>
