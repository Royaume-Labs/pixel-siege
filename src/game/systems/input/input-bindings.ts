/**
 * Abstract input actions and how they are read. The keys bound to them live in
 * `shared/constants/controls.ts`; only the player rebinds them.
 */

/**
 * Abstract input actions. Continuous actions (movement) are read with
 * `isDown()`, edge actions (jump, dash, interact, view toggle, pause…) are
 * read once with `wasPressed()`.
 */
export const INPUT_ACTIONS = Object.freeze({
  FORWARD: "move-forward",
  BACKWARD: "move-backward",
  LEFT: "move-left",
  RIGHT: "move-right",
  JUMP: "jump",
  DASH: "dash",
  SLIDE: "slide",
  SLAM: "slam",
  FIRE: "fire",
  /** Held: aim down sights (right button; Shift still dashes). */
  AIM: "aim",
  INTERACT: "interact",
  USE_STATION: "use-station",
  RELOAD: "reload",
  DROP: "drop-weapon",
  GRENADE: "throw-grenade",
  MEDKIT: "use-medkit",
  SHIELD: "shield",
  FIST_BUMP: "gesture-fist-bump",
  TAUNT: "gesture-taunt",
  SELECT_WEAPON: "select-weapon",
  SWITCH_WEAPON: "switch-weapon",
  /** Held: the list of the players of the session. */
  SHOW_PLAYERS: "show-players",
  TOGGLE_VIEW: "toggle-view",
  TOGGLE_AUDIO: "toggle-audio",
  NIGHT_VISION: "toggle-night-vision",
  PAUSE: "pause",
  TOGGLE_PAUSE: "toggle-pause",
  OPEN_MAP: "open-map",
  OPEN_CHAT: "open-chat",
  /** Held: talk to the players around. */
  PUSH_TO_TALK: "push-to-talk",
  TOGGLE_VOICE: "toggle-voice",
})

export type InputAction = (typeof INPUT_ACTIONS)[keyof typeof INPUT_ACTIONS]

/** Actions held down. The movement keys and the key of the players' list are tracked in every state. */
export const HELD_ACTIONS: ReadonlySet<string> = Object.freeze(
  new Set<string>([
    INPUT_ACTIONS.FORWARD,
    INPUT_ACTIONS.BACKWARD,
    INPUT_ACTIONS.LEFT,
    INPUT_ACTIONS.RIGHT,
    INPUT_ACTIONS.DASH,
    INPUT_ACTIONS.FIRE,
    INPUT_ACTIONS.AIM,
    INPUT_ACTIONS.PUSH_TO_TALK,
    INPUT_ACTIONS.GRENADE,
    INPUT_ACTIONS.SHOW_PLAYERS,
  ]),
)

/** Actions read before the playing-state filter. */
export const GLOBAL_EDGE_ACTIONS: ReadonlySet<string> = Object.freeze(new Set<string>([INPUT_ACTIONS.PAUSE, INPUT_ACTIONS.TOGGLE_PAUSE]))

/** Actions bound to the mouse wheel (`deltaY` sign gives the direction). */
export const WHEEL_ACTION = INPUT_ACTIONS.SWITCH_WEAPON

/** Keyboard codes whose default browser action is prevented. Not Escape: the interface's pause reads it too, and steps aside only from a key marked used. */
export const PREVENT_DEFAULT_CODES = Object.freeze(new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"]))

/** Actions `weapon-1` and `weapon-2` select a weapon slot: the loadout holds two. */
export const WEAPON_SLOT_PREFIX = "weapon-"
export const MIN_WEAPON_SLOT = 1
export const MAX_WEAPON_SLOT = 2

/**
 * Parse an action into a weapon slot index, or `null`.
 */
export const parseWeaponSlot = (action: string): number | null => {
  if (typeof action !== "string" || !action.startsWith(WEAPON_SLOT_PREFIX)) {
    return null
  }

  const suffix = action.slice(WEAPON_SLOT_PREFIX.length)

  if (!/^\d+$/.test(suffix)) return null

  const slot = Number.parseInt(suffix, 10)
  return slot >= MIN_WEAPON_SLOT && slot <= MAX_WEAPON_SLOT ? slot : null
}
