import { Collider, type ColliderConfig } from "@/game/world/collision/collider"
import type { InputAction } from "@/game/systems/input/input-bindings"
import type { GameInput } from "@/game/core/game-input"
import { World } from "@/game/world/world"

/**
 * Test helper building a real `World` around one collider box so the player
 * systems are exercised against its collision queries. Never imported
 * by application code.
 */

/**
 * Create a collider box.
 *
 * @param [config] Collider bounds and options.
 */
export const createBox = ({ minx = 1, maxx = 3, miny = 0, maxy = 2, minz = 1, maxz = 3, ...rest }: Partial<ColliderConfig> = {}): Collider => {
  return new Collider({ minx, maxx, miny, maxy, minz, maxz, ...rest })
}

/** A generated `World` with `box` in it, or nothing at all. */
export const createBoxWorld = ({ box = null }: { box?: Collider | null } = {}): World => {
  const world = new World({
    generator: {
      generate: () => ({
        seedStr: "TEST",
        colliders: box ? [box] : [],
        spawn: { x: 0, z: 0 },
      }),
    },
  })
  return world.regenerate("TEST")
}

/** What the tests set by hand on an input: what is down, what was pressed, the look of the frame, the digit key and the wheel. */
export interface StubInput extends GameInput {
  down: Set<InputAction | string>
  pressed: Set<InputAction | string>
  look: {
    x: number
    y: number
  }
  /** The slot the next digit key selects, and the wheel steps waiting: read once, then cleared. */
  state: {
    slot: number | null
    wheel: number
    locked: boolean
  }
}

/**
 * An input of the tests, answering everything the game asks of one: what is
 * down and what was pressed is set by hand, and the pointer is never locked.
 */
export const createStubInput = (): StubInput => {
  const down = new Set<string>()
  const pressed = new Set<string>()
  const look = { x: 0, y: 0 }
  const state = { slot: null as number | null, wheel: 0, locked: false }
  return {
    down,
    pressed,
    look,
    state,
    isDown: (action: string) => down.has(action),
    wasPressed: (action: string) => pressed.has(action),
    consumeLook(
      out: {
        x: number
        y: number
      } = { x: 0, y: 0 },
    ) {
      out.x = look.x
      out.y = look.y
      look.x = 0
      look.y = 0
      return out
    },
    consumeWheelSteps: () => {
      const steps = state.wheel
      state.wheel = 0
      return steps
    },
    consumeWeaponSlot: () => {
      const slot = state.slot
      state.slot = null
      return slot
    },
    setControls: () => {},
    setTouch: () => {},
    attach: () => false,
    setActive: () => {},
    release: () => {},
    requestPointerLock: () => {},
    exitPointerLock: () => {},
    get pointerLocked() {
      return state.locked
    },
    endFrame: () => {
      pressed.clear()
    },
    dispose: () => {},
  }
}
