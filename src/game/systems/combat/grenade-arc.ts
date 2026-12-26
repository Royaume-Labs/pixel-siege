/*
 * Where a grenade thrown now would fly and burst: the projectile motion of
 * `ProjectileSystem`, run ahead without spawning anything.
 */
export interface ArcPoint {
  x: number
  y: number
  z: number
}

export interface ArcThrow {
  from: ArcPoint
  velocity: ArcPoint
  gravity: number
  life: number
  minY: number
}

interface ArcWorld {
  rayWorld(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
  ): { t: number } | null
}

const STEP = 1 / 30

/** The points of the flight, the last one being where it bursts. */
export function grenadeArc(
  { from, velocity, gravity, life, minY }: ArcThrow,
  world: ArcWorld,
): ArcPoint[] {
  const points = [{ ...from }]
  let { x, y, z } = from
  let vy = velocity.y
  for (let left = life; left > 0; left -= STEP) {
    const dx = velocity.x * STEP
    const dy = vy * STEP
    const dz = velocity.z * STEP
    const length = Math.hypot(dx, dy, dz)
    const hit = length
      ? world.rayWorld(x, y, z, dx / length, dy / length, dz / length, length)
      : null
    const part = hit ? hit.t / length : 1
    x += dx * part
    y += dy * part
    z += dz * part
    vy -= gravity * STEP
    points.push({ x, y: Math.max(y, minY), z })
    if (hit || y < minY) break
  }
  return points
}
