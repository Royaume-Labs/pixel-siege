import {
  GLOBAL_EDGE_ACTIONS,
  HELD_ACTIONS,
  INPUT_ACTIONS,
  KEY_BINDINGS,
  MOUSE_BINDINGS,
  PREVENT_DEFAULT_CODES,
  WHEEL_ACTION,
  parseWeaponSlot,
} from './input-bindings.ts'

/**
 * Facts emitted by the input layer on the EventBus.
 */
export const INPUT_EVENTS = Object.freeze({
  POINTER_LOCK_CHANGED: 'pointer-lock-changed',
  POINTER_LOCK_LOST: 'pointer-lock-lost',
})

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
  declare hadLock: any
  declare pointerLocked: any
  declare disposed: any
  declare selectedWeaponSlot: number
  declare eventBus: null
  declare canvas: null
  declare windowTarget: null
  declare documentTarget: null
  declare wheelHandler: any
  declare mouseUpHandler: any
  declare contextMenuHandler: any
  declare mouseDownHandler: any
  declare mouseMoveHandler: any
  declare keyUpHandler: any
  declare keyDownHandler: any
  declare listeners: any
  declare blurHandler: () => void
  declare pointerLockHandler: () => void
  declare wheelSteps: number
  declare lookY: number
  declare lookX: number
  declare pressed: Set<unknown>
  declare mouseButtons: Set<unknown>
  declare heldCodes: Set<unknown>
  declare attached: boolean
  declare active: boolean
  /**
   * @param {object} [options]
   * @param {object} [options.documentTarget] Document-like target (defaults
   *   to `globalThis.document`).
   * @param {object} [options.windowTarget] Window-like target (defaults to
   *   `globalThis.window`).
   * @param {object} [options.canvas] Canvas receiving mouse events and pointer
   *   lock (optional).
   * @param {{ emit: (eventName: string, payload: unknown) => void }} [options.eventBus]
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
  }: { documentTarget?: object; windowTarget?: object; canvas?: object; eventBus?: { emit: (eventName: string, payload: unknown) => void } } = {}) {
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
    this.mouseButtons = new Set()
    this.pressed = new Set()
    this.lookX = 0
    this.lookY = 0
    this.wheelSteps = 0
    this.selectedWeaponSlot = null

    this.listeners = []

    this.keyDownHandler = (event: any) => this.#onKeyDown(event)
    this.keyUpHandler = (event: any) => this.#onKeyUp(event)
    this.mouseDownHandler = (event: any) => this.#onMouseDown(event)
    this.mouseUpHandler = (event: any) => this.#onMouseUp(event)
    this.mouseMoveHandler = (event: any) => this.#onMouseMove(event)
    this.wheelHandler = (event: any) => this.#onWheel(event)
    this.contextMenuHandler = (event: { preventDefault: () => any }) => event?.preventDefault?.()
    this.pointerLockHandler = () => this.#onPointerLockChange()
    this.blurHandler = () => this.#onBlur()
  }

  /**
   * Register every DOM listener once. Calling it again while attached does
   * nothing, so duplicate listeners can never accumulate.
   *
   * @returns {boolean} Whether listeners are attached.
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

    const add = (target: { addEventListener: (arg0: any, arg1: any) => void } | null, type: string, handler: any) => {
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
   * @param {boolean} active
   */
  setActive(active: boolean) {
    this.active = Boolean(active)
    // Edges never cross a state change: an Escape typed on the menu must not
    // pause the run that starts afterwards.
    this.pressed.clear()
    if (!this.active) {
      this.lookX = 0
      this.lookY = 0
      this.wheelSteps = 0
      this.selectedWeaponSlot = null
    }
  }

  /**
   * Whether an action is currently held (movement keys or mouse buttons).
   *
   * @param {string} action One of `INPUT_ACTIONS`.
   * @returns {boolean}
   */
  isDown(action: string): boolean {
    for (const button of this.mouseButtons) {
      if (MOUSE_BINDINGS[button] === action) return true
    }
    for (const code of this.heldCodes) {
      if (KEY_BINDINGS[code] === action) return true
    }
    return false
  }

  /**
   * Whether an action was pressed since the last `endFrame()`.
   *
   * @param {string} action One of `INPUT_ACTIONS`.
   * @returns {boolean}
   */
  wasPressed(action: string): boolean {
    return this.pressed.has(action)
  }

  /**
   * Read and clear the accumulated mouse look delta, in raw pixels
   * (`movementX` / `movementY`).
   *
   * @param {{ x: number, y: number }} [out]
   * @returns {{ x: number, y: number }}
   */
  consumeLook(out: { x: number; y: number } = { x: 0, y: 0 }): { x: number; y: number } {
    out.x = this.lookX
    out.y = this.lookY
    this.lookX = 0
    this.lookY = 0
    return out
  }

  /**
   * Read and clear the accumulated wheel steps: `+1` per notch down, `-1` per
   * notch up (legacy `cycleWeapon(e.deltaY > 0 ? 1 : -1)`).
   *
   * @returns {number}
   */
  consumeWheelSteps(): number {
    const steps = this.wheelSteps
    this.wheelSteps = 0
    return steps
  }

  /**
   * Read and clear the last digit key slot (`1..9`), or `null`.
   *
   * @returns {number|null}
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
    const target = this.canvas ?? this.documentTarget
    // Raw mouse deltas: with OS acceleration Chromium on Windows sometimes
    // reports a huge jump. Browsers without the option reject, then lock plain.
    // Refused right after an exit: the next click on the canvas asks again.
    target
      ?.requestPointerLock?.({ unadjustedMovement: true })
      ?.catch?.(() => target.requestPointerLock()?.catch?.(() => {}))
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
    this.heldCodes.clear()
    this.mouseButtons.clear()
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

  #onKeyDown(event: { defaultPrevented: any; target: { tagName: string }; code: any; preventDefault: () => void; repeat: any }) {
    if (this.disposed || !event) return
    // A key the interface already used (Escape on a dialog) is not ours.
    if (event.defaultPrevented || event.target?.tagName === 'INPUT') return

    const code = event.code
    const action = KEY_BINDINGS[code] ?? null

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

    if (PREVENT_DEFAULT_CODES.has(code)) event.preventDefault?.()

    const slot = parseWeaponSlot(code)
    if (slot !== null) {
      this.selectedWeaponSlot = slot
      this.pressed.add(INPUT_ACTIONS.SELECT_WEAPON)
      return
    }

    if (action) this.pressed.add(action)
  }

  #onKeyUp(event: { code: any }) {
    if (this.disposed || !event) return
    this.heldCodes.delete(event.code)
  }

  #onMouseDown(event: { button: string | number }) {
    if (this.disposed || !event || !this.active) return
    // Legacy: `if (!document.pointerLockElement) requestLock()`.
    if (!this.documentTarget?.pointerLockElement) this.requestPointerLock()

    const action = MOUSE_BINDINGS[event.button] ?? null
    if (!action) return
    this.pressed.add(action)
    if (HELD_ACTIONS.has(action)) this.mouseButtons.add(event.button)
  }

  #onMouseUp(event: { button: any }) {
    if (this.disposed || !event) return
    this.mouseButtons.delete(event.button)
  }

  #onMouseMove(event: { movementX: any; movementY: any }) {
    if (this.disposed || !event || !this.active) return
    if (!this.#isPointerLocked()) return
    this.lookX += event.movementX ?? 0
    this.lookY += event.movementY ?? 0
  }

  #onWheel(event: { deltaY: number }) {
    if (this.disposed || !event || !this.active) return
    if (WHEEL_ACTION !== INPUT_ACTIONS.SWITCH_WEAPON) return
    this.wheelSteps += event.deltaY > 0 ? 1 : -1
  }

  #onBlur() {
    if (this.disposed) return
    this.heldCodes.clear()
    this.mouseButtons.clear()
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

  #emit(eventName: any, payload: any) {
    this.eventBus?.emit(eventName, payload)
  }
}
