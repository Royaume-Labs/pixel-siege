import type { BindableAction, Bindings } from "@/shared/constants/controls"
import { DEFAULT_SETTINGS as GAME_DEFAULTS, SETTING_RANGES } from "@/shared/constants/settings"
import type { Settings as GameSettings } from "@/shared/types/settings"
import { DEFAULT_SETTINGS as CATALOGUE_DEFAULTS, figureOf } from "@/data/settings"
import type { SettingValue, Settings as Catalogue } from "@/types/settings"
import { keyLabel } from "@/lib/key-label"

/*
 * The bridge between the interface's catalogue and the game's settings: a
 * setting the catalogue names and the game honours is read from the game's
 * here, and written into it one at a time. What the catalogue names and the
 * game holds no part of stays in the catalogue, where the interface reads it.
 */

/** The bindings the catalogue names, by the action the game binds them to. */
export const KEY_OF: Readonly<Record<string, BindableAction>> = {
  "keys.forward": "move-forward",
  "keys.back": "move-backward",
  "keys.left": "move-left",
  "keys.right": "move-right",
  "keys.jump": "jump",
  "keys.sprint": "dash",
  "keys.crouch": "slide",
  "keys.reload": "reload",
  "keys.interact": "interact",
  "keys.inventory": "use-station",
  "keys.map": "open-map",
  "keys.drop": "drop-weapon",
  "keys.grenade": "throw-grenade",
  "keys.medkit": "use-medkit",
  "keys.nextWeapon": "switch-weapon",
  "keys.weapon1": "weapon-1",
  "keys.weapon2": "weapon-2",
  "keys.chat": "open-chat",
  "keys.talk": "push-to-talk",
  "keys.voice": "toggle-voice",
  "keys.players": "show-players",
  "keys.view": "toggle-view",
  "keys.audio": "toggle-audio",
  "keys.nightVision": "toggle-night-vision",
  "keys.check": "gesture-fist-bump",
  "keys.taunt": "gesture-taunt",
  "keys.pause": "toggle-pause",
}

/** What an AZERTY keyboard prints on a key the browser names by its QWERTY place: `KeyW` prints Z, `Digit1` prints & unshifted. */
const AZERTY: Readonly<Record<string, string>> = {
  KeyQ: "A",
  KeyW: "Z",
  KeyE: "E",
  KeyR: "R",
  KeyT: "T",
  KeyY: "Y",
  KeyU: "U",
  KeyI: "I",
  KeyO: "O",
  KeyP: "P",
  KeyA: "Q",
  KeyS: "S",
  KeyD: "D",
  KeyF: "F",
  KeyG: "G",
  KeyH: "H",
  KeyJ: "J",
  KeyK: "K",
  KeyL: "L",
  Semicolon: "M",
  KeyZ: "W",
  KeyX: "X",
  KeyC: "C",
  KeyV: "V",
  KeyB: "B",
  KeyN: "N",
  KeyM: ",",
  Digit1: "&",
  Digit2: "é",
  Digit3: '"',
  Digit4: "'",
  Digit5: "(",
  Digit6: "-",
  Digit7: "è",
  Digit8: "_",
  Digit9: "ç",
  Digit0: "à",
}

/** The key of the browser under a code of the game where it is no letter: the interface's names of keys read those. */
const KEY_OF_CODE: Readonly<Record<string, string>> = {
  Space: " ",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  ControlLeft: "Control",
  ControlRight: "Control",
  AltLeft: "Alt",
  AltRight: "Alt",
  AltGraph: "AltGraph",
  Enter: "Enter",
  Escape: "Escape",
  Backspace: "Backspace",
  Delete: "Delete",
  Tab: "Tab",
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
  CapsLock: "CapsLock",
  ContextMenu: "ContextMenu",
  Insert: "Insert",
  Mouse0: "Clic gauche",
  Mouse1: "Clic molette",
  Mouse2: "Clic droit",
  Mouse3: "Souris 4",
  Mouse4: "Souris 5",
}

const LETTER = /^Key([A-Z])$/
const DIGIT = /^\d$/
const CAPITAL = /^[A-Z]$/
/** A name that is a code already: a function key, a keypad key. */
const CODE = /^[A-Z][a-zA-Z0-9]+$/

const named = (code: string) => (KEY_OF_CODE[code] ? keyLabel(KEY_OF_CODE[code]) : "")

/** The code of each name the interface gives a key: the left one of two that share a name, as it comes first. */
const CODE_OF_NAME = new Map<string, string>()
for (const code of Object.keys(KEY_OF_CODE)) {
  const name = named(code)
  if (name && !CODE_OF_NAME.has(name)) CODE_OF_NAME.set(name, code)
}

/** What a keyboard prints on a letter key, by code: as AZERTY where `azerty` says so, as QWERTY otherwise. */
const letterOf = (code: string, azerty: boolean) => {
  if (LETTER.test(code)) return azerty ? (AZERTY[code] ?? code.slice(3)) : code.slice(3)

  // The semicolon key prints M on an AZERTY keyboard.
  return azerty && code === "Semicolon" ? AZERTY.Semicolon : ""
}

/** The name the interface gives a key of the game, as the keyboard of the disposition prints it. */
export const keyNameOf = (code: string, layout: string): string => {
  const namedKey = named(code)
  if (namedKey) return namedKey
  if (code.startsWith("Digit")) return code.slice(5)

  return letterOf(code, layout === "azerty") || code
}

/** The code of the game under a name the interface gives; `null` where no key is named so. */
export const keyCodeOf = (name: string, layout: string): string | null => {
  const code = CODE_OF_NAME.get(name) ?? (CODE.test(name) ? name : null)
  if (code) return code
  if (DIGIT.test(name)) return `Digit${name}`
  if (layout !== "azerty") return CAPITAL.test(name) ? `Key${name}` : null

  const printed = Object.entries(AZERTY).find(([, letter]) => letter.toUpperCase() === name)

  return printed ? printed[0] : null
}

const QUALITIES: readonly GameSettings["display"]["quality"][] = ["auto", "low", "medium", "high"]
const CROSSHAIRS: readonly GameSettings["hud"]["crosshair"][] = ["white", "green", "yellow", "cyan", "red", "none"]
const VOICES: readonly string[] = ["off", "push", "open"]

const rounded = (value: number) => Math.round(value * 100) / 100
/** A figure of the catalogue on the game's scale: the default of one stands for the default of the other. */
const scaled = (value: number, catalogue: number, game: number) => value * (game / catalogue)
const clamp = (name: keyof typeof SETTING_RANGES, value: number) => Math.min(SETTING_RANGES[name].max, Math.max(SETTING_RANGES[name].min, value))
/** The word among `choices`, `null` for any other. */
const oneOf = <T extends string>(choices: readonly T[], value: unknown): T | null => choices.find((choice) => choice === value) ?? null
const word = (choices: readonly string[], value: SettingValue, fallback: string) => oneOf(choices, String(value)) ?? fallback

/** A figure the catalogue gives, kept in the range of the game's setting; the game's default where it is no figure. */
const figure = (name: keyof typeof SETTING_RANGES, value: SettingValue, fallback: number) => {
  const number = Number(value)

  return Number.isFinite(number) ? clamp(name, number) : fallback
}
const flag = (value: SettingValue) => value === true
const sensitivity = (id: string, value: SettingValue, name: "sensitivity" | "aimSensitivity") =>
  clamp(name, scaled(figure(name, value, 0), figureOf(CATALOGUE_DEFAULTS, id), GAME_DEFAULTS.controls[name]))

/** How the catalogue says the voice of the player: cut, held to talk, or open. */
const voiceOf = ({ enabled, mode }: GameSettings["voice"]) => {
  if (!enabled) return "off"

  return mode === "push-to-talk" ? "push" : "open"
}

/** The keys the catalogue names on a line, as codes; none where the line names none that a key answers to. */
const namedCodes = (values: Catalogue, id: string): string[] => {
  const names = values[id]
  const disposition = String(values["keys.layout"] ?? CATALOGUE_DEFAULTS["keys.layout"])

  return Array.isArray(names) ? [...new Set(names.map((name) => keyCodeOf(name, disposition)).filter((code): code is string => code !== null))] : []
}

/** The game's bindings under the keys the catalogue names; an action the catalogue names no key for keeps its keys. */
const bindingsWith = (values: Catalogue, current: Bindings): Bindings =>
  Object.entries(KEY_OF).reduce((bindings, [id, action]) => {
    const codes = namedCodes(values, id)

    return codes.length ? { ...bindings, [action]: codes } : bindings
  }, current)

/** The bindings of the game under the names the catalogue gives its keys. */
const keysOfGame = (game: GameSettings): Catalogue =>
  Object.fromEntries(Object.entries(KEY_OF).map(([id, action]) => [id, [...new Set(game.controls.bindings[action].map((code) => keyNameOf(code, "azerty")))]]))

/** The game's settings under the names the catalogue gives them. */
export const fromGame = (game: GameSettings): Catalogue => ({
  "display.fullscreen": game.display.fullscreen,
  "display.fpsCap": String(game.display.maxFps),
  "render.textures": game.display.quality,
  "render.fov": game.display.fov,
  "feedback.screenShake": game.display.screenShake > 0,
  "hud.fps": game.display.showFps,
  "volume.master": game.audio.master,
  "volume.music": game.audio.music,
  "volume.effects": game.audio.effects,
  "volume.voice": game.voice.volume,
  "voice.chat": voiceOf(game.voice),
  "mouse.sensitivity": rounded(scaled(game.controls.sensitivity, figureOf(CATALOGUE_DEFAULTS, "mouse.sensitivity"), GAME_DEFAULTS.controls.sensitivity)),
  "mouse.adsSensitivity": rounded(
    scaled(game.controls.aimSensitivity, figureOf(CATALOGUE_DEFAULTS, "mouse.adsSensitivity"), GAME_DEFAULTS.controls.aimSensitivity),
  ),
  "mouse.invertY": game.controls.invertY,
  "a11y.holdToAim": !game.controls.toggleAim,
  "a11y.crosshairColor": game.hud.crosshair,
  "ui.scale": String(game.hud.scale),
  "ui.compass": game.hud.compass,
  ...keysOfGame(game),
})

/** The settings the catalogue names that the game honours. */
const BRIDGED: ReadonlySet<string> = new Set(Object.keys(fromGame(GAME_DEFAULTS)))

/** Whether the game honours the setting the catalogue names. */
export const isBridged = (id: string): boolean => BRIDGED.has(id)

/** How each bridged setting is written into the game's settings. */
const INTO: Readonly<Record<string, (game: GameSettings, value: SettingValue, values: Catalogue) => GameSettings>> = {
  "display.fullscreen": (game, value) => ({
    ...game,
    display: { ...game.display, fullscreen: flag(value) },
  }),
  "display.fpsCap": (game, value) => ({
    ...game,
    display: { ...game.display, maxFps: figure("maxFps", value, 0) },
  }),
  "render.textures": (game, value) => ({
    ...game,
    display: { ...game.display, quality: oneOf(QUALITIES, value) ?? "auto" },
  }),
  "render.fov": (game, value) => ({
    ...game,
    display: { ...game.display, fov: figure("fov", value, GAME_DEFAULTS.display.fov) },
  }),
  "feedback.screenShake": (game, value) => ({
    ...game,
    display: { ...game.display, screenShake: flag(value) ? GAME_DEFAULTS.display.screenShake : 0 },
  }),
  "hud.fps": (game, value) => ({
    ...game,
    display: { ...game.display, showFps: flag(value) },
  }),
  "volume.master": (game, value) => ({
    ...game,
    audio: { ...game.audio, master: figure("master", value, 0) },
  }),
  "volume.music": (game, value) => ({
    ...game,
    audio: { ...game.audio, music: figure("music", value, 0) },
  }),
  "volume.effects": (game, value) => ({
    ...game,
    audio: { ...game.audio, effects: figure("effects", value, 0) },
  }),
  "volume.voice": (game, value) => ({
    ...game,
    voice: { ...game.voice, volume: figure("volume", value, 0) },
  }),
  "voice.chat": (game, value) => {
    const voice = word(VOICES, value, "push")

    return {
      ...game,
      voice: { ...game.voice, enabled: voice !== "off", mode: voice === "open" ? "voice-activity" : "push-to-talk" },
    }
  },
  "mouse.sensitivity": (game, value) => ({
    ...game,
    controls: { ...game.controls, sensitivity: sensitivity("mouse.sensitivity", value, "sensitivity") },
  }),
  "mouse.adsSensitivity": (game, value) => ({
    ...game,
    controls: { ...game.controls, aimSensitivity: sensitivity("mouse.adsSensitivity", value, "aimSensitivity") },
  }),
  "mouse.invertY": (game, value) => ({
    ...game,
    controls: { ...game.controls, invertY: flag(value) },
  }),
  "a11y.holdToAim": (game, value) => ({
    ...game,
    controls: { ...game.controls, toggleAim: !flag(value) },
  }),
  "a11y.crosshairColor": (game, value) => ({
    ...game,
    hud: { ...game.hud, crosshair: oneOf(CROSSHAIRS, value) ?? GAME_DEFAULTS.hud.crosshair },
  }),
  "ui.scale": (game, value) => ({
    ...game,
    hud: { ...game.hud, scale: figure("scale", value, GAME_DEFAULTS.hud.scale) },
  }),
  "ui.compass": (game, value) => ({
    ...game,
    hud: { ...game.hud, compass: flag(value) },
  }),
}

const withBindings = (game: GameSettings, bindings: Bindings): GameSettings => ({
  ...game,
  controls: { ...game.controls, bindings },
})

/** The game's settings with the one setting the catalogue changed written into them; the same object where the game holds no part of it, or no key could be named. */
export const withSetting = (game: GameSettings, id: string, value: SettingValue, values: Catalogue): GameSettings => {
  const action = KEY_OF[id]

  if (action) {
    const codes = namedCodes({ ...values, [id]: value }, id)

    return codes.length ? withBindings(game, { ...game.controls.bindings, [action]: codes }) : game
  }

  // The disposition moves the four keys of movement, and names the others as its keyboard prints them.
  if (id === "keys.layout") return withBindings(game, bindingsWith({ ...values, [id]: value }, game.controls.bindings))

  return INTO[id]?.(game, value, values) ?? game
}
