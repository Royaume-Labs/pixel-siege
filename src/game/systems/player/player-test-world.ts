import { Collider } from "@/game/world/collision/collider"
import type { ColliderConfig } from "@/game/world/collision/collider"
import type { InputAction } from "@/game/systems/input/input-bindings"
import type { InputSystem } from "@/game/systems/input/input-system"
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
 */
export const createStubInput = (): StubInput => {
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
