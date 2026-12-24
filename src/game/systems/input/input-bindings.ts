/**
 * Legacy input bindings recovered from the former single-file game
 * (keydown / keyup / mousedown / mousemove / wheel / pointerlockchange
 * listeners around the `CONTRÔLES` section). They are frozen data: no system
 * may rebind them silently.
 */

/**
 * Abstract input actions. Continuous actions (movement) are read with
 * `isDown()`, edge actions (jump, dash, interact, view toggle, pause…) are
 * read once with `wasPressed()`.
 */
export const INPUT_ACTIONS = Object.freeze({
  FORWARD: 'move-forward',
  BACKWARD: 'move-backward',
  LEFT: 'move-left',
  RIGHT: 'move-right',
  JUMP: 'jump',
  DASH: 'dash',
  /** Legacy slam is the second-jump path, not a separate key. */
  SLAM: 'slam',
  FIRE: 'fire',
  /** Held: aim down sights (right button; Shift still dashes). */
  AIM: 'aim',
  INTERACT: 'interact',
  RELOAD: 'reload',
  DROP: 'drop-weapon',
  SHIELD: 'shield',
  SELECT_WEAPON: 'select-weapon',
  SWITCH_WEAPON: 'switch-weapon',
  TOGGLE_VIEW: 'toggle-view',
  TOGGLE_AUDIO: 'toggle-audio',
  PAUSE: 'pause',
  TOGGLE_PAUSE: 'toggle-pause',
  OPEN_CHAT: 'open-chat',
  /** Held: speak in the voice chat. */
  PUSH_TO_TALK: 'push-to-talk',
  TOGGLE_VOICE: 'toggle-voice',
})

export type InputAction = (typeof INPUT_ACTIONS)[keyof typeof INPUT_ACTIONS]

/**
 * Keyboard codes bound to actions (`KeyboardEvent.code`).
 */
export const KEY_BINDINGS: Readonly<Record<string, InputAction>> =
  Object.freeze({
    KeyW: INPUT_ACTIONS.FORWARD,
    ArrowUp: INPUT_ACTIONS.FORWARD,
    KeyS: INPUT_ACTIONS.BACKWARD,
    ArrowDown: INPUT_ACTIONS.BACKWARD,
    KeyA: INPUT_ACTIONS.LEFT,
    ArrowLeft: INPUT_ACTIONS.LEFT,
    KeyD: INPUT_ACTIONS.RIGHT,
    ArrowRight: INPUT_ACTIONS.RIGHT,
    Space: INPUT_ACTIONS.JUMP,
    ShiftLeft: INPUT_ACTIONS.DASH,
    ShiftRight: INPUT_ACTIONS.DASH,
    KeyR: INPUT_ACTIONS.RELOAD,
    KeyF: INPUT_ACTIONS.INTERACT,
    KeyG: INPUT_ACTIONS.DROP,
    KeyE: INPUT_ACTIONS.SHIELD,
    KeyV: INPUT_ACTIONS.TOGGLE_VIEW,
    KeyM: INPUT_ACTIONS.TOGGLE_AUDIO,
    KeyT: INPUT_ACTIONS.OPEN_CHAT,
    KeyB: INPUT_ACTIONS.PUSH_TO_TALK,
    KeyN: INPUT_ACTIONS.TOGGLE_VOICE,
    Tab: INPUT_ACTIONS.SWITCH_WEAPON,
    Escape: INPUT_ACTIONS.PAUSE,
    KeyP: INPUT_ACTIONS.TOGGLE_PAUSE,
  })

/**
 * Actions held continuously while their key or button is down. Legacy tracks
 * the movement keys (including Shift) even outside the playing state.
 */
export const HELD_ACTIONS: ReadonlySet<InputAction> = Object.freeze(
  new Set<InputAction>([
    INPUT_ACTIONS.FORWARD,
    INPUT_ACTIONS.BACKWARD,
    INPUT_ACTIONS.LEFT,
    INPUT_ACTIONS.RIGHT,
    INPUT_ACTIONS.DASH,
    INPUT_ACTIONS.FIRE,
    INPUT_ACTIONS.AIM,
    INPUT_ACTIONS.PUSH_TO_TALK,
  ]),
)

/** Actions read before the playing-state filter (legacy Escape / KeyP). */
export const GLOBAL_EDGE_ACTIONS: ReadonlySet<InputAction> = Object.freeze(
  new Set<InputAction>([INPUT_ACTIONS.PAUSE, INPUT_ACTIONS.TOGGLE_PAUSE]),
)

/** Mouse button (`MouseEvent.button`) bindings. */
export const MOUSE_BINDINGS: Readonly<Record<number, InputAction>> =
  Object.freeze({
    0: INPUT_ACTIONS.FIRE,
    2: INPUT_ACTIONS.AIM,
  })

/** Actions bound to the mouse wheel (`deltaY` sign gives the direction). */
export const WHEEL_ACTION = INPUT_ACTIONS.SWITCH_WEAPON

/** Keyboard codes whose default browser action is prevented (legacy). */
export const PREVENT_DEFAULT_CODES = Object.freeze(
  new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'Tab',
    'Escape',
  ]),
)

/** Legacy digit keys select a weapon slot (`Digit1`..`Digit9`). */
export const WEAPON_SLOT_PREFIX = 'Digit'
export const MIN_WEAPON_SLOT = 1
export const MAX_WEAPON_SLOT = 9

/**
 * Parse a `KeyboardEvent.code` into a weapon slot index, or `null`.
 *
 */
export function parseWeaponSlot(code: string): number | null {
  if (typeof code !== 'string' || !code.startsWith(WEAPON_SLOT_PREFIX)) {
    return null
  }
  const suffix = code.slice(WEAPON_SLOT_PREFIX.length)
  if (!/^\d+$/.test(suffix)) return null
  const slot = Number.parseInt(suffix, 10)
  return slot >= MIN_WEAPON_SLOT && slot <= MAX_WEAPON_SLOT ? slot : null
}
