import { Collider } from '../../world/collision/collider.ts'
import type { ColliderConfig } from '../../world/collision/collider.ts'
import type { InputAction } from '../input/input-bindings.ts'
import type { InputSystem } from '../input/input-system.ts'
import { World } from '../../world/world.ts'

/**
 * Test helper building a real `World` around one collider box so the player
 * systems are exercised against its collision queries. Never imported
 * by application code.
 */

/**
 * Create a collider box with legacy bounds.
 *
 * @param [config] Collider bounds and options.
 */
export function createBox({ minx = 1, maxx = 3, miny = 0, maxy = 2, minz = 1, maxz = 3, ...rest }: Partial<ColliderConfig> = {}): Collider {
  return new Collider({ minx, maxx, miny, maxy, minz, maxz, ...rest })
}

/** A generated `World` with `box` in it, or nothing at all. */
export function createBoxWorld({
  box = null,
}: {
  box?: Collider | null
} = {}): World {
  const world = new World({
    generator: {
      generate: () => ({
        seedStr: 'TEST',
        colliders: box ? [box] : [],
        spawn: { x: 0, z: 0 },
      }),
    },
  })
  return world.regenerate('TEST')
}

export type StubInput = InputSystem & {
  down: Set<InputAction | string>
  look: {
    x: number
    y: number
  }
}

/**
 * Minimal input double exposing the `InputSystem` read interface used by the
 * movement and interaction systems.
 *
 */
export function createStubInput(): StubInput {
  const down = new Set<string>()
  const pressed = new Set<string>()
  const look = { x: 0, y: 0 }
  // Only the members above are implemented: the systems under test need no
  // more of `InputSystem`.
  return {
    down,
    pressed,
    look,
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
    endFrame() {
      pressed.clear()
    },
  } as StubInput
}
