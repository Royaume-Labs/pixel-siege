import type { GameEventName } from '../../../shared/types/events.ts'
import {
  GLOBAL_EDGE_ACTIONS,
  HELD_ACTIONS,
  INPUT_ACTIONS,
  PREVENT_DEFAULT_CODES,
  WHEEL_ACTION,
  parseWeaponSlot,
} from './input-bindings.ts'
import type { InputAction } from './input-bindings.ts'
import { DEFAULT_SETTINGS } from '../../../shared/constants/settings.ts'
import type { BindableAction } from '../../../shared/constants/controls.ts'
import type { ControlSettings } from '../../../shared/types/settings.ts'
import type { EventEmitter } from '../../core/event-bus.ts'

/**
 * Facts emitted by the input layer on the EventBus.
 */
export const INPUT_EVENTS = Object.freeze({
  POINTER_LOCK_CHANGED: 'pointer-lock-changed',
  POINTER_LOCK_LOST: 'pointer-lock-lost',
})

/** The part of a document, window or canvas the input system uses. */
export interface InputTarget {
  addEventListener?(type: string, handler: (event: Event) => void): void
  removeEventListener?(type: string, handler: (event: Event) => void): void
  readonly pointerLockElement?: unknown
  requestPointerLock?(options?: {
    unadjustedMovement?: boolean
  }): Promise<void> | undefined
  exitPointerLock?(): void
}

export interface InputSystemOptions {
  documentTarget?: InputTarget | null
  windowTarget?: InputTarget | null
  canvas?: InputTarget | null
  eventBus?: EventEmitter | null
}

interface ListenerEntry {
  target: InputTarget
  type: string
  handler: (event: Event) => void
}

/**
 * Keyboard, mouse, wheel and pointer-lock input.
 *
 * The only system allowed to register DOM listeners (rules in
 * `src/game/systems/AGENTS.md`). It tracks held keys/buttons, one-frame press
 * edges, mouse look deltas and wheel steps, and exposes them as abstract
 * actions. It never moves the player, never mutates game state and never
 * touches React: losing the pointer lock emits `pointer-lock-lost` so the
 * `Game` orchestrator applies the legacy automatic pause.
 *
 * All browser targets are injectable so the system runs in Node (Vitest)
 * without a DOM. When no target is available, `attach()` is a no-op.
 */
export class InputSystem {
  declare hadLock: boolean
  declare pointerLocked: boolean
  declare disposed: boolean
  declare selectedWeaponSlot: number | null
  declare eventBus: EventEmitter | null
  declare canvas: InputTarget | null
  declare windowTarget: InputTarget | null
  declare documentTarget: InputTarget | null
  declare wheelHandler: (event: Event) => void
  declare mouseUpHandler: (event: Event) => void
  declare contextMenuHandler: (event: Event) => void
  declare mouseDownHandler: (event: Event) => void
  declare mouseMoveHandler: (event: Event) => void
  declare keyUpHandler: (event: Event) => void
  declare keyDownHandler: (event: Event) => void
  declare listeners: ListenerEntry[]
  declare blurHandler: () => void
  declare pointerLockHandler: () => void
  declare wheelSteps: number
  declare lookY: number
  declare lookX: number
  declare pressed: Set<InputAction>
  declare mouseButtons: Set<number>
  declare controls: Readonly<ControlSettings>
  /** Action of each bound code, rebuilt from the controls. */
  declare actions: Map<string, InputAction>
  /** Actions kept on by a press, for the toggle settings. */
  declare latched: Set<string>
  declare heldCodes: Set<string>
  /** Actions held by the on-screen controls. */
  declare heldTouches: Set<InputAction>
  /** Played on a touch screen: no pointer lock and no mouse. */
  declare touch: boolean
  declare attached: boolean
  declare active: boolean
  /**
   * @param [options.documentTarget] Document-like target (defaults
   *   to `globalThis.document`).
   * @param [options.windowTarget] Window-like target (defaults to
   *   `globalThis.window`).
   * @param [options.canvas] Canvas receiving mouse events and pointer
   *   lock (optional).
   */
  constructor({
    documentTarget = typeof globalThis.document !== 'undefined'
      ? globalThis.document
      : null,
    windowTarget = typeof globalThis.window !== 'undefined'
      ? globalThis.window
      : null,
    canvas = null,
    eventBus = null,
  }: InputSystemOptions = {}) {
    this.documentTarget = documentTarget
    this.windowTarget = windowTarget
    this.canvas = canvas
    this.eventBus = eventBus

    this.active = false
    this.attached = false
    this.disposed = false
    this.pointerLocked = false
    this.hadLock = false

    this.heldCodes = new Set()
    this.heldTouches = new Set()
    this.touch = false
    this.mouseButtons = new Set()
    this.pressed = new Set()
    this.lookX = 0
    this.lookY = 0
    this.wheelSteps = 0
    this.selectedWeaponSlot = null

    this.listeners = []
    this.latched = new Set()
    this.actions = new Map()
    this.setControls(DEFAULT_SETTINGS.controls)

    this.keyDownHandler = (event: Event) =>
      this.#onKeyDown(event as KeyboardEvent)
    this.keyUpHandler = (event: Event) => this.#onKeyUp(event as KeyboardEvent)
    this.mouseDownHandler = (event: Event) =>
      this.#onMouseDown(event as MouseEvent)
    this.mouseUpHandler = (event: Event) => this.#onMouseUp(event as MouseEvent)
    this.mouseMoveHandler = (event: Event) =>
      this.#onMouseMove(event as MouseEvent)
    this.wheelHandler = (event: Event) => this.#onWheel(event as WheelEvent)
    this.contextMenuHandler = (event: Event) => event?.preventDefault?.()
    this.pointerLockHandler = () => this.#onPointerLockChange()
    this.blurHandler = () => this.release()
  }

  /** Apply the player's keys and mouse options. */
  setControls(controls: Readonly<ControlSettings>) {
    this.controls = controls
    this.actions.clear()
    for (const [action, codes] of Object.entries(controls.bindings)) {
      for (const code of codes) this.actions.set(code, action as InputAction)
    }
    this.#release()
  }

  /**
   * Register every DOM listener once. Calling it again while attached does
   * nothing, so duplicate listeners can never accumulate.
   *
   * @returns Whether listeners are attached.
   */
  attach(): boolean {
    if (this.disposed) {
      throw new Error('Cannot attach a disposed input system')
    }
    if (this.attached) return true

    const doc = this.documentTarget
    const win = this.windowTarget
    const mouseTarget = this.canvas ?? doc
    if (!doc && !mouseTarget && !win) return false

    const add = (
      target: InputTarget | null,
      type: string,
      handler: (event: Event) => void,
    ) => {
      if (!target || typeof target.addEventListener !== 'function') return
      target.addEventListener(type, handler)
      this.listeners.push({ target, type, handler })
    }

    add(doc, 'keydown', this.keyDownHandler)
    add(doc, 'keyup', this.keyUpHandler)
    add(doc, 'mousemove', this.mouseMoveHandler)
    add(doc, 'pointerlockchange', this.pointerLockHandler)
    add(mouseTarget, 'mousedown', this.mouseDownHandler)
    add(mouseTarget, 'contextmenu', this.contextMenuHandler)
    add(win ?? doc, 'mouseup', this.mouseUpHandler)
    add(win ?? doc, 'wheel', this.wheelHandler)
    add(win ?? doc, 'blur', this.blurHandler)

    this.attached = this.listeners.length > 0
    return this.attached
  }

  /**
   * Enable or disable gameplay input. Outside the playing state edge actions,
   * mouse look and wheel are ignored; held movement keys are still tracked
   * like the legacy `MOVE_KEYS` handler.
   *
   */
  setActive(active: boolean) {
    this.active = Boolean(active)
    // Edges never cross a state change: an Escape typed on the menu must not
    // pause the run that starts afterwards.
    this.pressed.clear()
    if (!this.active) {
      this.heldTouches.clear()
      this.latched.clear()
      this.lookX = 0
      this.lookY = 0
      this.wheelSteps = 0
      this.selectedWeaponSlot = null
    }
  }

  /**
   * Whether an action is currently held (movement keys or mouse buttons).
   *
   * @param action One of `INPUT_ACTIONS`.
   */
  isDown(action: string): boolean {
    if (this.#isToggle(action)) return this.latched.has(action)
    for (const button of this.mouseButtons) {
      if (this.actions.get(`Mouse${button}`) === action) return true
    }
    for (const code of this.heldCodes) {
      if (this.actions.get(code) === action) return true
    }
    return this.heldTouches.has(action as InputAction)
  }

  /** An on-screen button or stick takes hold of an action. */
  pressTouch(action: BindableAction) {
    if (this.disposed) return
    if (GLOBAL_EDGE_ACTIONS.has(action)) {
      this.pressed.add(action as InputAction)
      return
    }
    if (!this.active) return
    this.#press(action as InputAction)
    if (HELD_ACTIONS.has(action)) {
      this.heldTouches.add(action as InputAction)
    }
  }

  releaseTouch(action: BindableAction) {
    this.heldTouches.delete(action as InputAction)
  }

  /** Aim on a touch screen: one tap to aim, the next one to stop. */
  toggleTouch(action: BindableAction) {
    if (!this.isDown(action)) return this.pressTouch(action)
    this.heldTouches.delete(action as InputAction)
    this.latched.delete(action)
  }

  /** A finger dragged over the view, counted like a mouse movement. */
  addLook(x: number, y: number) {
    if (this.disposed || !this.active) return
    this.lookX += x
    this.lookY += y
  }

  /**
   * Whether an action was pressed since the last `endFrame()`.
   *
   * @param action One of `INPUT_ACTIONS`.
   */
  wasPressed(action: string): boolean {
    return (this.pressed as Set<string>).has(action)
  }

  /**
   * Read and clear the accumulated mouse look delta, in raw pixels
   * (`movementX` / `movementY`).
   *
   */
  consumeLook(out: { x: number; y: number } = { x: 0, y: 0 }): {
    x: number
    y: number
  } {
    const { sensitivity, aimSensitivity, invertY } = this.controls
    const speed =
      sensitivity * (this.isDown(INPUT_ACTIONS.AIM) ? aimSensitivity : 1)
    out.x = this.lookX * speed
    out.y = this.lookY * speed * (invertY ? -1 : 1)
    this.lookX = 0
    this.lookY = 0
    return out
  }

  /**
   * Read and clear the accumulated wheel steps: `+1` per notch down, `-1` per
   * notch up (legacy `cycleWeapon(e.deltaY > 0 ? 1 : -1)`).
   *
   */
  consumeWheelSteps(): number {
    const steps = this.wheelSteps
    this.wheelSteps = 0
    return steps
  }

  /**
   * Read and clear the last digit key slot (`1..9`), or `null`.
   *
   */
  consumeWeaponSlot(): number | null {
    const slot = this.selectedWeaponSlot
    this.selectedWeaponSlot = null
    return slot
  }

  /**
   * Clear the one-frame edges (presses and look delta). Called by `Game` at
   * the end of each gameplay update.
   */
  endFrame() {
    this.pressed.clear()
    this.lookX = 0
    this.lookY = 0
  }

  /**
   * Request pointer lock on the canvas. Legacy `requestLock()`.
   */
  requestPointerLock() {
    if (this.touch) return
    const target = this.canvas ?? this.documentTarget
    // Raw mouse deltas: with OS acceleration Chromium on Windows sometimes
    // reports a huge jump. Browsers without the option reject, then lock plain.
    // Refused right after an exit: the next click on the canvas asks again.
    target
      ?.requestPointerLock?.({ unadjustedMovement: true })
      ?.catch?.(() => target.requestPointerLock!()?.catch?.(() => {}))
  }

  /**
   * Release the pointer lock, if any. Legacy `exitPointerLock()`.
   */
  exitPointerLock() {
    this.documentTarget?.exitPointerLock?.()
  }

  /**
   * Remove every listener and clear the input state. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const { target, type, handler } of this.listeners) {
      target.removeEventListener?.(type, handler)
    }
    this.listeners = []
    this.attached = false
    this.#release()
    this.pressed.clear()
    this.lookX = 0
    this.lookY = 0
    this.wheelSteps = 0
    this.selectedWeaponSlot = null
    this.pointerLocked = false
    this.hadLock = false
    this.active = false
    this.disposed = true
    this.documentTarget = null
    this.windowTarget = null
    this.canvas = null
    this.eventBus = null
  }

  #onKeyDown(event: KeyboardEvent) {
    if (this.disposed || !event) return
    // A key the interface already used (Escape on a dialog) is not ours.
    if (
      event.defaultPrevented ||
      (event.target as { tagName?: string } | null)?.tagName === 'INPUT'
    )
      return

    const code = event.code
    const action = this.actions.get(code) ?? null

    // Legacy: movement keys are tracked in every state.
    if (action && HELD_ACTIONS.has(action)) {
      this.heldCodes.add(code)
      if (PREVENT_DEFAULT_CODES.has(code)) event.preventDefault?.()
    }

    // Legacy: Escape and KeyP are read before the playing-state filter.
    if (action && GLOBAL_EDGE_ACTIONS.has(action)) {
      if (PREVENT_DEFAULT_CODES.has(code)) event.preventDefault?.()
      this.pressed.add(action)
      return
    }

    if (!this.active) return
    if (event.repeat) return

    // A bound key must not also scroll or open a browser menu; shortcuts stay.
    if (
      PREVENT_DEFAULT_CODES.has(code) ||
      (action && !event.ctrlKey && !event.metaKey)
    ) {
      event.preventDefault?.()
    }

    if (action) this.#press(action)
  }

  #press(action: InputAction) {
    if (this.#isToggle(action)) {
      // The press that releases a toggle does nothing else (no dash).
      if (this.latched.delete(action)) return
      this.latched.add(action)
    }
    const slot = parseWeaponSlot(action)
    if (slot !== null) {
      this.selectedWeaponSlot = slot
      this.pressed.add(INPUT_ACTIONS.SELECT_WEAPON)
      return
    }
    this.pressed.add(action)
  }

  #isToggle(action: string) {
    return (
      (action === INPUT_ACTIONS.AIM && this.controls.toggleAim) ||
      (action === INPUT_ACTIONS.DASH && this.controls.toggleSprint)
    )
  }

  /** Forget every held key, button and toggle. */
  #release() {
    this.heldCodes.clear()
    this.heldTouches.clear()
    this.mouseButtons.clear()
    this.latched.clear()
  }

  #onKeyUp(event: KeyboardEvent) {
    if (this.disposed || !event) return
    this.heldCodes.delete(event.code)
  }

  #onMouseDown(event: MouseEvent) {
    // A tap also sends emulated mouse events.
    if (this.disposed || !event || !this.active || this.touch) return
    // Legacy: `if (!document.pointerLockElement) requestLock()`.
    if (!this.documentTarget?.pointerLockElement) this.requestPointerLock()

    const action = this.actions.get(`Mouse${event.button}`) ?? null
    if (!action) return
    // Middle and side buttons would scroll or leave the page.
    if (event.button !== 0) event.preventDefault?.()
    this.#press(action)
    if (HELD_ACTIONS.has(action)) this.mouseButtons.add(event.button)
  }

  #onMouseUp(event: MouseEvent) {
    if (this.disposed || !event) return
    this.mouseButtons.delete(event.button)
  }

  #onMouseMove(event: MouseEvent) {
    if (this.disposed || !event || !this.active) return
    if (!this.#isPointerLocked()) return
    this.lookX += event.movementX ?? 0
    this.lookY += event.movementY ?? 0
  }

  #onWheel(event: WheelEvent) {
    if (this.disposed || !event || !this.active) return
    if (WHEEL_ACTION !== INPUT_ACTIONS.SWITCH_WEAPON) return
    this.wheelSteps += event.deltaY > 0 ? 1 : -1
  }

  /** Forget what is held, as when another window takes the keyboard. */
  release() {
    if (this.disposed) return
    this.#release()
    this.pressed.clear()
    this.lookX = 0
    this.lookY = 0
  }

  #onPointerLockChange() {
    if (this.disposed) return
    const locked = this.#isPointerLocked()
    this.pointerLocked = locked
    this.#emit(INPUT_EVENTS.POINTER_LOCK_CHANGED, { locked })

    if (locked) {
      this.hadLock = true
    } else if (this.hadLock && this.active) {
      // Legacy: losing the lock during a run opens the pause screen.
      this.hadLock = false
      this.#emit(INPUT_EVENTS.POINTER_LOCK_LOST, {})
    }
  }

  #isPointerLocked() {
    const element = this.documentTarget?.pointerLockElement ?? null
    if (!element) return false
    return this.canvas ? element === this.canvas : true
  }

  #emit(eventName: GameEventName, payload: unknown) {
    this.eventBus?.emit(eventName, payload)
  }
}
