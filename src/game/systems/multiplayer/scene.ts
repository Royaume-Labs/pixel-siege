/*
 * Scenery kept alike on every machine: what one player breaks or moves is
 * done again by the others.
 */
import type { LinkContext } from './context.ts'
import type { SceneAction } from './messages.ts'

/** Reach of a shoulder charge, the same ray finds the door again. */
const BREACH_REACH = 4

export function createScene(
  context: LinkContext,
  act: (action: SceneAction) => void,
) {
  /** Ground weapons every machine knows of. */
  let known = snapshot()

  function snapshot() {
    const items = context.ground()?.items ?? []
    return new Map(
      items.map(({ runtime, x, y, z }) => [
        `${runtime.id}:${x.toFixed(1)}:${z.toFixed(1)}`,
        {
          weapon: runtime.id,
          rarity: runtime.rarityIdx,
          tunes: runtime.tunes,
          x,
          y,
          z,
        },
      ]),
    )
  }

  return {
    /** Report the weapons the local player took or left. */
    watch() {
      const now = snapshot()
      for (const [key, item] of known) {
        if (!now.has(key)) act({ type: 'weapon-removed', ...item })
      }
      for (const [key, item] of now) {
        if (!known.has(key)) act({ type: 'weapon-added', ...item })
      }
      known = now
    },
    apply(action: SceneAction) {
      const destruction = context.destruction()
      const ground = context.ground()
      if (action.type === 'gunfire') {
        context.gunfire(action)
      } else if (action.type === 'round') {
        context.ghostRound(action.round)
      } else if (action.type === 'shot') {
        destruction?.fire(action.pose, action.reach ?? undefined)
      } else if (action.type === 'blast') {
        const { x, y, z, radius } = action
        destruction?.blast(x, y, z, radius)
        context.boom(x, y, z, radius)
        // A charge its thrower set off is no longer there.
        context.clearRounds(x, y, z)
      } else if (action.type === 'breach') {
        const { x, y, z, dx, dz } = action
        const hit = context.world.rayWorld(x, y + 1, z, dx, 0, dz, BREACH_REACH)
        if (hit?.col?.kind === 'door') hit.col.deactivate()
      } else if (action.type === 'weapon-added') {
        const { weapon, rarity, tunes, x, y, z } = action
        const runtime = context.weapons.createInstance(weapon, {
          rarityIdx: rarity,
        })
        runtime.tunes = { ...tunes }
        ground?.add(runtime, x, y, z)
        known = snapshot()
      } else {
        const index = ground?.items.findIndex(
          (item) =>
            item.runtime.id === action.weapon &&
            Math.hypot(item.x - action.x, item.z - action.z) < 0.2,
        )
        if (index !== undefined && index >= 0) ground!.items.splice(index, 1)
        known = snapshot()
      }
    },
  }
}
