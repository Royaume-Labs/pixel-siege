/**
 * Every bindable action and its default keys, shared by the input system and
 * the settings screen. A binding is a `KeyboardEvent.code` or `Mouse<button>`.
 */
export const DEFAULT_BINDINGS = Object.freeze({
  'move-forward': Object.freeze(['KeyW', 'ArrowUp']),
  'move-backward': Object.freeze(['KeyS', 'ArrowDown']),
  'move-left': Object.freeze(['KeyA', 'ArrowLeft']),
  'move-right': Object.freeze(['KeyD', 'ArrowRight']),
  jump: Object.freeze(['Space']),
  dash: Object.freeze(['ShiftLeft', 'ShiftRight']),
  fire: Object.freeze(['Mouse0']),
  aim: Object.freeze(['Mouse2']),
  reload: Object.freeze(['KeyR']),
  interact: Object.freeze(['KeyF']),
  /** The stations of the break: buying and tuning, apart from picking up. */
  'use-station': Object.freeze(['KeyU']),
  'drop-weapon': Object.freeze(['KeyG']),
  'throw-grenade': Object.freeze(['KeyQ']),
  'use-medkit': Object.freeze(['KeyX']),
  shield: Object.freeze(['KeyE']),
  slide: Object.freeze(['KeyC']),
  'gesture-fist-bump': Object.freeze(['KeyH']),
  'gesture-taunt': Object.freeze(['KeyJ']),
  'switch-weapon': Object.freeze(['Tab']),
  'weapon-1': Object.freeze(['Digit1']),
  'weapon-2': Object.freeze(['Digit2']),
  'weapon-3': Object.freeze(['Digit3']),
  'weapon-4': Object.freeze(['Digit4']),
  'weapon-5': Object.freeze(['Digit5']),
  'weapon-6': Object.freeze(['Digit6']),
  'weapon-7': Object.freeze(['Digit7']),
  'weapon-8': Object.freeze(['Digit8']),
  'weapon-9': Object.freeze(['Digit9']),
  'toggle-view': Object.freeze(['KeyV']),
  'toggle-audio': Object.freeze(['KeyM']),
  'toggle-night-vision': Object.freeze(['KeyL']),
  'open-chat': Object.freeze(['KeyT']),
  'push-to-talk': Object.freeze(['KeyB']),
  'toggle-voice': Object.freeze(['KeyN']),
  'toggle-pause': Object.freeze(['KeyP']),
  'open-map': Object.freeze(['KeyK']),
  /** Fixed: the browser always releases the pointer lock on Escape. */
  pause: Object.freeze(['Escape']),
})

export type BindableAction = keyof typeof DEFAULT_BINDINGS

export type Bindings = Readonly<Record<BindableAction, readonly string[]>>
