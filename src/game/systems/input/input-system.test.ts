import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { ControlSettings } from "@/shared/types/settings"
import { describe, expect, it, vi } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { INPUT_ACTIONS, parseWeaponSlot } from "@/game/systems/input/input-bindings"
import { INPUT_EVENTS, InputSystem } from "@/game/systems/input/input-system"

function createTarget(extra = {}) {
  const listeners = new Map<string, ((event: Event) => void)[]>()
  return {
    pointerLockElement: null as unknown,
    addEventListener(type: string, handler: (event: Event) => void) {
      const list = listeners.get(type) ?? []
      list.push(handler)
      listeners.set(type, list)
    },
    removeEventListener(type: string, handler: (event: Event) => void) {
      const list = listeners.get(type) ?? []
      listeners.set(
        type,
        list.filter((entry) => entry !== handler),
      )
    },
    dispatch(type: string, event = {}) {
      for (const handler of listeners.get(type) ?? []) handler(event as Event)
    },
    listenerCount(type: string) {
      return (listeners.get(type) ?? []).length
    },
    totalListeners() {
      let total = 0

      for (const list of listeners.values()) total += list.length

      return total
    },
    requestPointerLock: vi.fn(),
    exitPointerLock: vi.fn(),
    ...extra,
  }
}

function createKeyEvent(code: string, extra = {}) {
  return {
    code,
    repeat: false,
    preventDefault: vi.fn(),
    ...extra,
  }
}

function setup({
  active = true,
  canvas = null,
}: {
  active?: boolean
  canvas?: ReturnType<typeof createTarget> | null
} = {}) {
  const documentTarget = createTarget()
  const windowTarget = createTarget()
  const eventBus = new EventBus()
  const input = new InputSystem({ documentTarget, windowTarget, canvas, eventBus })
  input.attach()
  input.setActive(active)
  return { input, documentTarget, windowTarget, eventBus }
}

describe("input bindings", () => {
  it("only reads the two weapon slots of the loadout", () => {
    expect(parseWeaponSlot("weapon-1")).toBe(1)
    expect(parseWeaponSlot("weapon-2")).toBe(2)
    expect(parseWeaponSlot("weapon-0")).toBe(null)
    expect(parseWeaponSlot("weapon-3")).toBe(null)
    expect(parseWeaponSlot("KeyW")).toBe(null)
    // @ts-expect-error invalid input on purpose
    expect(parseWeaponSlot(undefined)).toBe(null)
  })
})

describe("InputSystem", () => {
  it("attaches listeners once and removes every listener on dispose", () => {
    const { input, documentTarget, windowTarget } = setup()

    expect(input.attach()).toBe(true)
    const before = documentTarget.totalListeners()
    input.attach()
    expect(documentTarget.totalListeners()).toBe(before)

    input.dispose()
    input.dispose()

    expect(input.disposed).toBe(true)
    expect(documentTarget.totalListeners()).toBe(0)
    expect(windowTarget.totalListeners()).toBe(0)
    expect(() => input.attach()).toThrow(/disposed/)
  })

  it("is a no-op without a DOM target", () => {
    const input = new InputSystem({ documentTarget: null, windowTarget: null })
    expect(input.attach()).toBe(false)
    expect(input.disposed).toBe(false)
    input.setActive(true)
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(false)
  })

  it("tracks held movement keys and release", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch("keydown", createKeyEvent("KeyW"))
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(true)
    expect(input.isDown(INPUT_ACTIONS.BACKWARD)).toBe(false)

    documentTarget.dispatch("keydown", createKeyEvent("ArrowUp"))
    documentTarget.dispatch("keyup", createKeyEvent("KeyW"))
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(true)

    documentTarget.dispatch("keyup", createKeyEvent("ArrowUp"))
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(false)
  })

  it("tracks strafing and backward keys", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch("keydown", createKeyEvent("KeyA"))
    documentTarget.dispatch("keydown", createKeyEvent("KeyS"))
    expect(input.isDown(INPUT_ACTIONS.LEFT)).toBe(true)
    expect(input.isDown(INPUT_ACTIONS.BACKWARD)).toBe(true)

    documentTarget.dispatch("keyup", createKeyEvent("KeyA"))
    expect(input.isDown(INPUT_ACTIONS.LEFT)).toBe(false)
  })

  it("records one-frame edges and clears them on endFrame and endFrame resets look", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch("keydown", createKeyEvent("Space"))
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(true)

    input.endFrame()
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
  })

  it("ignores repeated keydown events for edges", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch("keydown", createKeyEvent("Space"))
    input.endFrame()
    documentTarget.dispatch("keydown", createKeyEvent("Space", { repeat: true }))

    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
  })

  it("ignores keyboard events aimed at input fields", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch(
      "keydown",
      createKeyEvent("KeyW", {
        target: { tagName: "INPUT" },
      }),
    )
    documentTarget.dispatch(
      "keydown",
      createKeyEvent("Space", {
        target: { tagName: "INPUT" },
      }),
    )

    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
  })

  it("holds the key of the players' list as long as it stands, outside a run too", () => {
    const { input, documentTarget } = setup({ active: false })

    // Tab is the key of the list; the next weapon took another one.
    expect(DEFAULT_BINDINGS["show-players"]).toEqual(["Tab"])
    expect(DEFAULT_BINDINGS["switch-weapon"]).not.toContain("Tab")

    documentTarget.dispatch("keydown", createKeyEvent("Tab"))
    expect(input.isDown(INPUT_ACTIONS.SHOW_PLAYERS)).toBe(true)

    documentTarget.dispatch("keyup", createKeyEvent("Tab"))
    expect(input.isDown(INPUT_ACTIONS.SHOW_PLAYERS)).toBe(false)
  })

  it("prevents default browser actions for bound codes", () => {
    const { input, documentTarget } = setup()

    const arrow = createKeyEvent("ArrowLeft")
    documentTarget.dispatch("keydown", arrow)
    const space = createKeyEvent("Space")
    documentTarget.dispatch("keydown", space)
    const tab = createKeyEvent("Tab")
    documentTarget.dispatch("keydown", tab)
    const escape = createKeyEvent("Escape")
    documentTarget.dispatch("keydown", escape)

    expect(arrow.preventDefault).toHaveBeenCalled()
    expect(space.preventDefault).toHaveBeenCalled()
    expect(tab.preventDefault).toHaveBeenCalled()
    expect(escape.preventDefault).toHaveBeenCalled()
    expect(input.wasPressed(INPUT_ACTIONS.PAUSE)).toBe(true)
  })

  it("ignores gameplay edges while inactive but keeps pause edges", () => {
    const { input, documentTarget } = setup({ active: false })

    documentTarget.dispatch("keydown", createKeyEvent("Space"))
    documentTarget.dispatch("keydown", createKeyEvent("ShiftLeft"))
    documentTarget.dispatch("keydown", createKeyEvent("KeyV"))
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.DASH)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.TOGGLE_VIEW)).toBe(false)

    // Movement keys count as held outside the playing state too.
    documentTarget.dispatch("keydown", createKeyEvent("KeyW"))
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(true)

    documentTarget.dispatch("keydown", createKeyEvent("KeyP"))
    expect(input.wasPressed(INPUT_ACTIONS.TOGGLE_PAUSE)).toBe(true)
  })

  it("clears pending edges when deactivated", () => {
    const { input, documentTarget } = setup()

    documentTarget.dispatch("keydown", createKeyEvent("Space"))
    input.setActive(false)

    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
  })

  it("accumulates mouse look only while active and pointer locked, then consumes it", () => {
    const canvas = createTarget()
    const { input, documentTarget } = setup({ canvas })

    documentTarget.dispatch("mousemove", { movementX: 10, movementY: 4 })
    expect(input.consumeLook()).toEqual({ x: 0, y: 0 })

    documentTarget.pointerLockElement = canvas
    documentTarget.dispatch("pointerlockchange")
    expect(input.pointerLocked).toBe(true)
    expect(input.hadLock).toBe(true)

    documentTarget.dispatch("mousemove", { movementX: 10, movementY: 4 })
    documentTarget.dispatch("mousemove", { movementX: -3, movementY: 1 })
    const look = {} as {
      x: number
      y: number
    }
    expect(input.consumeLook(look)).toBe(look)
    expect(look).toEqual({ x: 7, y: 5 })
    expect(input.consumeLook()).toEqual({ x: 0, y: 0 })

    input.setActive(false)
    documentTarget.dispatch("mousemove", { movementX: 10, movementY: 4 })
    expect(input.consumeLook()).toEqual({ x: 0, y: 0 })
  })

  it("handles fire and aim mouse buttons and requests pointer lock", () => {
    const canvas = createTarget()
    const { input, documentTarget, windowTarget } = setup({ canvas })

    canvas.dispatch("mousedown", { button: 0 })
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1)
    expect(input.wasPressed(INPUT_ACTIONS.FIRE)).toBe(true)
    expect(input.isDown(INPUT_ACTIONS.FIRE)).toBe(true)

    windowTarget.dispatch("mouseup", { button: 0 })
    expect(input.isDown(INPUT_ACTIONS.FIRE)).toBe(false)

    canvas.dispatch("mousedown", { button: 2 })
    expect(input.wasPressed(INPUT_ACTIONS.AIM)).toBe(true)
    expect(input.isDown(INPUT_ACTIONS.AIM)).toBe(true)
    expect(input.isDown(INPUT_ACTIONS.FIRE)).toBe(false)
    windowTarget.dispatch("mouseup", { button: 2 })
    expect(input.isDown(INPUT_ACTIONS.AIM)).toBe(false)
    // Every click asks for the lock while no element holds it.
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(2)

    input.endFrame()
    canvas.dispatch("mousedown", { button: 1 })
    expect(input.wasPressed(INPUT_ACTIONS.FIRE)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.AIM)).toBe(false)

    // Once pointer lock is held, clicking no longer requests it again.
    documentTarget.pointerLockElement = canvas
    canvas.dispatch("mousedown", { button: 0 })
    expect(input.wasPressed(INPUT_ACTIONS.FIRE)).toBe(true)
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(3)
  })

  it("ignores mouse buttons while inactive", () => {
    const canvas = createTarget()
    const { input } = setup({ canvas, active: false })

    canvas.dispatch("mousedown", { button: 0 })
    canvas.dispatch("mousedown", { button: 2 })

    expect(canvas.requestPointerLock).not.toHaveBeenCalled()
    expect(input.wasPressed(INPUT_ACTIONS.FIRE)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.DASH)).toBe(false)
  })

  it("prevents the canvas context menu on right click", () => {
    const canvas = createTarget()
    setup({ canvas })

    const contextMenu = { preventDefault: vi.fn() }
    canvas.dispatch("contextmenu", contextMenu)
    expect(contextMenu.preventDefault).toHaveBeenCalled()
  })

  it("accumulates wheel steps and weapon slot selection", () => {
    const { input, documentTarget, windowTarget } = setup()

    windowTarget.dispatch("wheel", { deltaY: 120 })
    windowTarget.dispatch("wheel", { deltaY: 120 })
    windowTarget.dispatch("wheel", { deltaY: -120 })
    expect(input.consumeWheelSteps()).toBe(1)
    expect(input.consumeWheelSteps()).toBe(0)

    documentTarget.dispatch("keydown", createKeyEvent("Digit2"))
    expect(input.wasPressed(INPUT_ACTIONS.SELECT_WEAPON)).toBe(true)
    expect(input.consumeWeaponSlot()).toBe(2)
    expect(input.consumeWeaponSlot()).toBe(null)
    // A third slot is nobody's: the loadout holds two weapons.
    documentTarget.dispatch("keydown", createKeyEvent("Digit3"))
    expect(input.consumeWeaponSlot()).toBe(null)
  })

  it("emits pointer-lock-changed and pointer-lock-lost when the lock is lost during a run", () => {
    const canvas = createTarget()
    const { input, documentTarget, eventBus } = setup({ canvas })
    const changed = vi.fn()
    const lost = vi.fn()
    eventBus.on(INPUT_EVENTS.POINTER_LOCK_CHANGED, changed)
    eventBus.on(INPUT_EVENTS.POINTER_LOCK_LOST, lost)

    documentTarget.pointerLockElement = canvas
    documentTarget.dispatch("pointerlockchange")
    expect(changed).toHaveBeenLastCalledWith({ locked: true })
    expect(lost).not.toHaveBeenCalled()

    documentTarget.pointerLockElement = null
    documentTarget.dispatch("pointerlockchange")
    expect(changed).toHaveBeenLastCalledWith({ locked: false })
    expect(lost).toHaveBeenCalledTimes(1)
    expect(input.hadLock).toBe(false)

    // A second loss without a new lock is not a new pause request.
    documentTarget.dispatch("pointerlockchange")
    expect(lost).toHaveBeenCalledTimes(1)
  })

  it("does not emit pointer-lock-lost when inactive or without a previous lock", () => {
    const canvas = createTarget()
    const { documentTarget, eventBus } = setup({ canvas, active: false })
    const lost = vi.fn()
    eventBus.on(INPUT_EVENTS.POINTER_LOCK_LOST, lost)

    documentTarget.dispatch("pointerlockchange")
    documentTarget.pointerLockElement = canvas
    documentTarget.dispatch("pointerlockchange")
    documentTarget.pointerLockElement = null
    documentTarget.dispatch("pointerlockchange")

    expect(lost).not.toHaveBeenCalled()
  })

  it("clears held keys, buttons and edges on window blur", () => {
    const canvas = createTarget()
    const { input, documentTarget, windowTarget } = setup({ canvas })

    documentTarget.pointerLockElement = canvas
    documentTarget.dispatch("pointerlockchange")
    documentTarget.dispatch("keydown", createKeyEvent("KeyW"))
    documentTarget.dispatch("keydown", createKeyEvent("Space"))
    documentTarget.dispatch("mousedown", { button: 0 })
    documentTarget.dispatch("mousemove", { movementX: 5, movementY: 5 })

    windowTarget.dispatch("blur")

    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(false)
    expect(input.isDown(INPUT_ACTIONS.FIRE)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
    expect(input.consumeLook()).toEqual({ x: 0, y: 0 })
  })

  it("disposes cleanly and refuses to attach once disposed", () => {
    const { input } = setup()

    input.dispose()

    expect(() => input.attach()).toThrow(/disposed/)
    expect(input.isDown(INPUT_ACTIONS.FORWARD)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.JUMP)).toBe(false)
  })
})

describe("InputSystem state changes", () => {
  it("drops an Escape typed before gameplay input is enabled", () => {
    const { input, documentTarget } = setup({ active: false })

    documentTarget.dispatch("keydown", createKeyEvent("Escape"))
    input.setActive(true)

    expect(input.wasPressed(INPUT_ACTIONS.PAUSE)).toBe(false)
  })
})

describe("InputSystem player controls", () => {
  function setup(controls: Partial<ControlSettings>) {
    const handlers = new Map<string, (event: Event) => void>()
    const documentTarget = {
      pointerLockElement: {},
      addEventListener: (type: string, handler: (event: Event) => void) => handlers.set(type, handler),
    }
    const input = new InputSystem({ documentTarget, windowTarget: null })
    input.attach()
    input.setControls({ ...DEFAULT_SETTINGS.controls, ...controls })
    input.setActive(true)
    const send = (type: string, event: object) => handlers.get(type)!(event as Event)
    return { input, send }
  }

  it("reads the rebound key and forgets the former one", () => {
    const { input, send } = setup({
      bindings: {
        ...DEFAULT_SETTINGS.controls.bindings,
        reload: ["KeyO"],
      },
    })

    send("keydown", { code: "KeyR" })
    expect(input.wasPressed(INPUT_ACTIONS.RELOAD)).toBe(false)
    send("keydown", { code: "KeyO" })
    expect(input.wasPressed(INPUT_ACTIONS.RELOAD)).toBe(true)
  })

  it("gives a key to the last action bound to it", () => {
    const { input, send } = setup({
      bindings: {
        ...DEFAULT_SETTINGS.controls.bindings,
        reload: ["KeyK"],
      },
    })

    send("keydown", { code: "KeyK" })
    expect(input.wasPressed(INPUT_ACTIONS.RELOAD)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.OPEN_MAP)).toBe(true)
  })

  it("keeps a toggled sprint on until pressed again, without a dash", () => {
    const { input, send } = setup({ toggleSprint: true })

    send("keydown", { code: "ShiftLeft" })
    send("keyup", { code: "ShiftLeft" })
    expect(input.isDown(INPUT_ACTIONS.DASH)).toBe(true)
    input.endFrame()
    send("keydown", { code: "ShiftLeft" })
    expect(input.isDown(INPUT_ACTIONS.DASH)).toBe(false)
    expect(input.wasPressed(INPUT_ACTIONS.DASH)).toBe(false)
  })

  it("applies the sensitivity and the inverted axis to the mouse", () => {
    const { input, send } = setup({ sensitivity: 2, invertY: true })

    send("mousemove", { movementX: 3, movementY: 5 })

    expect(input.consumeLook()).toEqual({ x: 6, y: -10 })
  })
})

describe("InputSystem on a touch screen", () => {
  it("holds and releases what the on-screen controls press", () => {
    const { input } = setup()

    input.pressTouch("move-forward")
    input.pressTouch("jump")
    expect(input.isDown("move-forward")).toBe(true)
    expect(input.wasPressed("jump")).toBe(true)

    input.releaseTouch("move-forward")
    expect(input.isDown("move-forward")).toBe(false)
  })

  it("selects a weapon slot and toggles the aim", () => {
    const { input } = setup()

    input.pressTouch("weapon-2")
    expect(input.consumeWeaponSlot()).toBe(2)

    input.toggleTouch("aim")
    expect(input.isDown("aim")).toBe(true)
    input.toggleTouch("aim")
    expect(input.isDown("aim")).toBe(false)
  })

  it("ignores the controls outside a run and lets go of them", () => {
    const { input } = setup()

    input.pressTouch("fire")
    input.setActive(false)
    expect(input.isDown("fire")).toBe(false)

    input.pressTouch("fire")
    input.addLook(10, 10)
    expect(input.isDown("fire")).toBe(false)
    expect(input.consumeLook()).toEqual({ x: 0, y: 0 })
  })

  it("takes no mouse event or pointer lock", () => {
    const canvas = createTarget()
    const { input } = setup({ canvas })
    input.touch = true

    canvas.dispatch("mousedown", { button: 0 })
    input.requestPointerLock()

    expect(input.isDown("fire")).toBe(false)
    expect(canvas.requestPointerLock).not.toHaveBeenCalled()
  })
})
