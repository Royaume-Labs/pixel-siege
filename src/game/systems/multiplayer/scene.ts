/*
 * Scenery kept alike on every machine: what one player breaks or moves is
 * done again by the others.
 */
import type { LinkContext } from "@/game/systems/multiplayer/context"
import type { SceneAction } from "@/game/systems/multiplayer/messages"

export const createScene = (context: LinkContext, act: (action: SceneAction) => void) => {
  const snapshot = () => {
    const items = context.ground()?.items ?? []
    return new Map(
      items.map(({ runtime, x, y, z }) => [
        `${runtime.id}:${x.toFixed(1)}:${z.toFixed(1)}`,
        { weapon: runtime.id, rarity: runtime.rarityIdx, tunes: runtime.tunes, attachments: runtime.attachments, tags: runtime.tags, x, y, z },
      ]),
    )
  }

  /** Ground weapons every machine knows of. */
  let known = snapshot()

  return {
    /** Report the weapons the local player took or left. */
    watch() {
      const now = snapshot()

      for (const [key, item] of known) {
        if (!now.has(key)) act({ type: "weapon-removed", ...item })
      }

      for (const [key, item] of now) {
        if (!known.has(key)) act({ type: "weapon-added", ...item })
      }

      known = now
    },
    apply(action: SceneAction) {
      const ground = context.ground()

      if (action.type === "gunfire") {
        context.gunfire(action)
      } else if (action.type === "round") {
        context.ghostRound(action.round)
      } else if (action.type === "blast") {
        const { x, y, z, radius } = action
        context.boom(x, y, z, radius)
      } else if (action.type === "weapon-added") {
        const { weapon, rarity, tunes, attachments, tags, x, y, z } = action
        const runtime = context.weapons.createInstance(weapon, { rarityIdx: rarity })
        runtime.tunes = { ...tunes }
        runtime.attachments = { ...attachments }
        runtime.tags = { ...tags }

        if (Number.isFinite(runtime.magSize)) {
          runtime.magSize = runtime.magazine([])
          runtime.mag = runtime.magSize
        }

        ground?.add(runtime, x, y, z)
        known = snapshot()
      } else {
        const index = ground?.items.findIndex((item) => item.runtime.id === action.weapon && Math.hypot(item.x - action.x, item.z - action.z) < 0.2)
        if (index !== undefined && index >= 0) ground!.items.splice(index, 1)
        known = snapshot()
      }
    },
  }
}
