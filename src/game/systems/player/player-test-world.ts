import { THEMES } from '../../data/themes.ts'
import { Collider } from '../../world/collision/collider.ts'
import { World } from '../../world/world.ts'
import { STRUCTURE_CATEGORIES } from '../../world/world-constants.ts'

/**
 * Test helper building a real `World` around one collider box so the player
 * systems are exercised against the Task 06 collision queries. Never imported
 * by application code.
 */

/**
 * Create a collider box with legacy bounds.
 *
 * @param {object} [config] Collider bounds and options.
 * @returns {Collider}
 */
export function createBox({
  minx = 1,
  maxx = 3,
  miny = 0,
  maxy = 2,
  minz = 1,
  maxz = 3,
  ...rest
}: object = {}): Collider {
  return new Collider({ minx, maxx, miny, maxy, minz, maxz, ...rest })
}

/**
 * Create a generated `World` containing `box` (or no collider at all).
 *
 * @param {object} [options]
 * @param {Collider|null} [options.box] Collider to place in the world.
 * @param {string} [options.category] Structure category of the collider.
 * @returns {World}
 */
export function createBoxWorld({
  box = null,
  category = STRUCTURE_CATEGORIES.BUILDING,
}: { box?: Collider | null; category?: string } = {}): World {
  const colliders = box ? [box] : []
  const structure = {
    id: 'box-1',
    definitionId: 'house',
    category,
    colliders,
    dispose() {},
  }
  const world = new World({
    generator: {
      generate: () => ({
        seedStr: 'TEST',
        seed: 1,
        theme: THEMES[0],
        structures: box ? [structure] : [],
        colliders,
        spawn: { x: 0, z: 0 },
        occupancy: new Int8Array(64 * 64),
      }),
    },
  })
  world.regenerate('TEST')
  return world
}

/**
 * Minimal input double exposing the `InputSystem` read interface used by the
 * movement and interaction systems.
 *
 * @returns {object}
 */
export function createStubInput(): object {
  const down = new Set()
  const pressed = new Set()
  const look = { x: 0, y: 0 }
  return {
    down,
    pressed,
    look,
    isDown: (action: unknown) => down.has(action),
    wasPressed: (action: unknown) => pressed.has(action),
    consumeLook(out = { x: 0, y: 0 }) {
      out.x = look.x
      out.y = look.y
      look.x = 0
      look.y = 0
      return out
    },
    endFrame() {
      pressed.clear()
    },
  }
}
