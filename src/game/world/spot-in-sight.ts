/*
 * Where a zombie comes up around a player: a free spot, and one the player
 * can see, so that nothing appears out of nowhere.
 */
import type { Point } from "@/game/world/world-constants"
import type { World } from "@/game/world/world"

/** What the search asks of a world. */
export type SpotWorld = Pick<World, "spawnManager" | "heightAt" | "rayWorld">

/** The point of a spot the eye of the player must reach, above its ground. */
const SPOT_HEIGHT = 1.2

/**
 * A free spot between `min` and `max` metres of `around`, where the player
 * stands: the first of `attempts` draws that nothing of the world hides from
 * their eye at `eyeY`; the last free one when every one is hidden; null when
 * none is free. `clear` rejects the spots a body may not stand on.
 */
export const randomSpotInSight = (
  world: SpotWorld,
  random: () => number,
  around: Readonly<Point>,
  eyeY: number,
  ring: {
    min: number
    max: number
  },
  attempts: number,
  clear?: (x: number, z: number) => boolean,
): Point | null => {
  let spot: Point | null = null

  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = world.spawnManager.randomFreeSpot(random, around, ring.min, ring.max)

    if (!candidate || (clear && !clear(candidate.x, candidate.z))) continue

    spot = candidate
    const fromY = world.heightAt(candidate.x, candidate.z) + SPOT_HEIGHT
    const x = around.x - candidate.x
    const y = eyeY - fromY
    const z = around.z - candidate.z
    const length = Math.hypot(x, y, z) || 1
    const blocked = world.rayWorld(candidate.x, fromY, candidate.z, x / length, y / length, z / length, length)

    if (!blocked) break
  }

  return spot
}
