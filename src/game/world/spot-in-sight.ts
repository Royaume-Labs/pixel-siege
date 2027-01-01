/*
 * Where a zombie comes up around a player: a free spot, and one the player
 * can see for a wave, or one they cannot for a zombie brought back.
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
    if (!hidden(world, around, eyeY, candidate)) break
  }

  return spot
}

/**
 * A free spot between `min` and `max` metres of `around` that the player at
 * `yaw` does not see: the best of `attempts` draws, a spot the world hides
 * from their eye over one behind their back over one in plain sight; null
 * when none is free. `clear` rejects the spots a body may not stand on.
 */
export const randomSpotOutOfSight = (
  world: SpotWorld,
  random: () => number,
  around: Readonly<Point>,
  yaw: number,
  eyeY: number,
  ring: {
    min: number
    max: number
  },
  attempts: number,
  clear?: (x: number, z: number) => boolean,
): Point | null => {
  let best: Point | null = null
  let rank = -1

  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = world.spawnManager.randomFreeSpot(random, around, ring.min, ring.max)

    if (!candidate || (clear && !clear(candidate.x, candidate.z))) continue

    // The player looks towards -z turned by `yaw`: behind them is the other half.
    const behind = (candidate.x - around.x) * Math.sin(yaw) + (candidate.z - around.z) * Math.cos(yaw) > 0
    const sight = behind ? 2 : hidden(world, around, eyeY, candidate) ? 1 : 0

    if (sight > rank) {
      rank = sight
      best = candidate
    }
    if (rank === 2) break
  }

  return best
}

/** Whether the world hides a spot from the eye of the player: something stands between the two. */
const hidden = (world: SpotWorld, around: Readonly<Point>, eyeY: number, spot: Readonly<Point>): boolean => {
  const fromY = world.heightAt(spot.x, spot.z) + SPOT_HEIGHT
  const x = around.x - spot.x
  const y = eyeY - fromY
  const z = around.z - spot.z
  const length = Math.hypot(x, y, z) || 1

  return world.rayWorld(spot.x, fromY, spot.z, x / length, y / length, z / length, length) !== null
}
