/* The enemies as the rays and the deliveries see them: flat views, reused from one frame to the next. */

import type { EnemyView } from "@/game/weapons/types"

/** An enemy actor, or a flat stand-in carrying its own coordinates. */
export type ViewedEnemy = {
  position?: {
    x: number
    y: number
    z: number
  }
  radius?: number
  height?: number
  alive?: boolean
} & Partial<{
  x: number
  y: number
  z: number
}>

/**
 * Fills `views` with the enemies of the frame and returns it. Nothing is
 * allocated once the views exist: the same array serves every shot.
 */
export const collectEnemyViews = (views: EnemyView[], enemies: Iterable<ViewedEnemy | null | undefined>): EnemyView[] => {
  let count = 0

  for (const enemy of enemies) {
    if (!enemy) continue
    // Without a `position`, the enemy carries the coordinates itself.
    const position = enemy.position ?? enemy
    let view = views[count]

    if (!view) {
      view = { actor: enemy, x: 0, y: 0, z: 0, radius: 0, height: 0, dead: false }
      views[count] = view
    }

    view.actor = enemy
    view.x = position.x ?? 0
    view.y = position.y ?? 0
    view.z = position.z ?? 0
    view.radius = enemy.radius ?? 0.4
    view.height = enemy.height ?? 1.8
    view.dead = enemy.alive === false
    count += 1
  }

  views.length = count
  return views
}
