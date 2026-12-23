import { WORLD_HALF_EXTENT } from '../world-constants.ts'

/**
 * Pure collision queries over a collider collection, transcribing the legacy
 * `collideCircle`, `rayAABB`, `rayWorld` and `rayEnemies` helpers exactly:
 * same tolerances, same filters, same push rules, same return shapes.
 *
 * The queries are pure with respect to the world: they never mutate a collider
 * and only `collideCircle` with `doResolve` moves the queried position. They
 * accept any collider exposing the legacy AABB fields (`Collider` instances in
 * a real world, plain descriptors in tests), keep no module-level mutable
 * state and are re-entrant across worlds. Every query returns its result in a
 * fresh object unless the caller passes a reusable `out` object, which is
 * filled and returned instead (allocation-free hot path).
 */

/** Support band below the top of a collider (legacy `feetY >= maxy - 0.45`). */
export const SUPPORT_BAND_BELOW = 0.45

/** Support band above the top of a collider (legacy `feetY <= maxy + 0.35`). */
export const SUPPORT_BAND_ABOVE = 0.35

/** Vertical step a collider may have before blocking (legacy `feetY + 0.32`). */
export const VERTICAL_STEP = 0.32

/** Top overlap window of the body (legacy `miny >= top - 0.05`). */
export const VERTICAL_TOP_MARGIN = 0.05

/** Below this squared distance the circle centre is considered inside the box. */
export const INSIDE_EPSILON = 1e-8

/** Slab test axis epsilon and minimum horizontal ray length (legacy `1e-8`). */
export const RAY_EPSILON = 1e-8

/** Ground plane height used by the world ray query. */
export const GROUND_Y = 0

/** Legacy `clamp`. */
function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

function fill(out: { t: number; col: object | null; ground: boolean } | null | undefined, t: number, col: object | null, ground: boolean) {
  if (out === null || out === undefined) return { t, col, ground }
  out.t = t
  out.col = col
  out.ground = ground
  return out
}

function fillEnemy(out: { t: number; e: object } | null | undefined, t: number, enemy: object) {
  if (out === null || out === undefined) return { t, e: enemy }
  out.t = t
  out.e = enemy
  return out
}

/**
 * Circle versus world colliders, with ground support detection and optional
 * movement resolution. Mirrors the legacy `collideCircle(pos, rad, feetY,
 * bodyH, doResolve)`.
 *
 * @param {readonly object[]} colliders Collider collection, in emission order.
 * @param {{ x: number, z: number }} pos Circle centre; pushed out of the boxes
 *   when `doResolve` is true.
 * @param {number} radius Circle radius.
 * @param {number} feetY Y of the bottom of the body.
 * @param {number} bodyHeight Height of the body.
 * @param {boolean} [doResolve] Push `pos` out of every overlapping box.
 * @param {{ hit: boolean, support: number|null }|null} [out] Optional reusable
 *   result object.
 * @returns {{ hit: boolean, support: number|null }} `hit` is true when a box
 *   overlaps the circle, `support` is the highest top the feet rest on (null
 *   when nothing supports them).
 */
export function collideCircle(
  colliders: readonly object[],
  pos: { x: number; z: number },
  radius: number,
  feetY: number,
  bodyHeight: number,
  doResolve: boolean = false,
  out: { hit: boolean; support: number | null } | null = null,
): { hit: boolean; support: number | null } {
  const result =
    out === null || out === undefined ? { hit: false, support: null } : out
  result.hit = false
  result.support = null
  const top = feetY + bodyHeight

  for (let k = 0; k < colliders.length; k++) {
    const c = colliders[k]
    if (!c.alive || !c.solid) continue
    // Broad phase on X / Z.
    if (
      c.maxx < pos.x - radius ||
      c.minx > pos.x + radius ||
      c.maxz < pos.z - radius ||
      c.minz > pos.z + radius
    ) {
      continue
    }
    // Support: standing on top of the box.
    if (feetY >= c.maxy - SUPPORT_BAND_BELOW) {
      if (feetY <= c.maxy + SUPPORT_BAND_ABOVE) {
        result.support =
          result.support === null ? c.maxy : Math.max(result.support, c.maxy)
      }
      continue
    }
    // Vertical overlap filter.
    if (
      c.maxy <= feetY + VERTICAL_STEP ||
      c.miny >= top - VERTICAL_TOP_MARGIN
    ) {
      continue
    }
    // Circle versus AABB through the clamped closest point.
    const nx = clamp(pos.x, c.minx, c.maxx)
    const nz = clamp(pos.z, c.minz, c.maxz)
    const dx = pos.x - nx
    const dz = pos.z - nz
    const d2 = dx * dx + dz * dz
    if (d2 >= radius * radius) continue
    result.hit = true
    if (!doResolve) continue
    if (d2 > INSIDE_EPSILON) {
      const d = Math.sqrt(d2)
      const penetration = radius - d
      pos.x += (dx / d) * penetration
      pos.z += (dz / d) * penetration
    } else {
      // Centre inside the box: push towards the nearest face.
      const left = pos.x - c.minx
      const right = c.maxx - pos.x
      const front = pos.z - c.minz
      const back = c.maxz - pos.z
      const nearest = Math.min(left, right, front, back)
      if (nearest === left) pos.x = c.minx - radius
      else if (nearest === right) pos.x = c.maxx + radius
      else if (nearest === front) pos.z = c.minz - radius
      else pos.z = c.maxz + radius
    }
  }
  return result
}

/**
 * Slab ray / AABB test (legacy `rayAABB`). Returns the entry parameter `t` of
 * the first intersection, or `-1` when the ray misses or starts past the box.
 *
 * @param {number} ox
 * @param {number} oy
 * @param {number} oz
 * @param {number} dx
 * @param {number} dy
 * @param {number} dz
 * @param {object} collider
 * @returns {number} Entry `t` (>= 0), or `-1` on a miss.
 */
export function rayAABB(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, collider: object): number {
  const c = collider
  let tmin = 0
  let tmax = 1e9

  // X slab.
  if (Math.abs(dx) < RAY_EPSILON) {
    if (ox < c.minx || ox > c.maxx) return -1
  } else {
    let t1 = (c.minx - ox) / dx
    let t2 = (c.maxx - ox) / dx
    if (t1 > t2) {
      const swap = t1
      t1 = t2
      t2 = swap
    }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    if (tmin > tmax) return -1
  }

  // Y slab.
  if (Math.abs(dy) < RAY_EPSILON) {
    if (oy < c.miny || oy > c.maxy) return -1
  } else {
    let t1 = (c.miny - oy) / dy
    let t2 = (c.maxy - oy) / dy
    if (t1 > t2) {
      const swap = t1
      t1 = t2
      t2 = swap
    }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    if (tmin > tmax) return -1
  }

  // Z slab.
  if (Math.abs(dz) < RAY_EPSILON) {
    if (oz < c.minz || oz > c.maxz) return -1
  } else {
    let t1 = (c.minz - oz) / dz
    let t2 = (c.maxz - oz) / dz
    if (t1 > t2) {
      const swap = t1
      t1 = t2
      t2 = swap
    }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    if (tmin > tmax) return -1
  }

  return tmin
}

/**
 * Ray versus the world colliders (legacy `rayWorld`): nearest alive collider
 * hit strictly closer than `maxT`, or the ground plane `y = 0` when the ray
 * goes down and hits it first.
 *
 * @param {readonly object[]} colliders
 * @param {number} ox
 * @param {number} oy
 * @param {number} oz
 * @param {number} dx
 * @param {number} dy
 * @param {number} dz
 * @param {number} maxT Maximum distance.
 * @param {object|null} [skipCollider] Collider ignored by the query.
 * @param {{ t: number, col: object|null, ground: boolean }|null} [out]
 * @returns {{ t: number, col: object|null, ground: boolean }|null} `ground`
 *   is true when the hit is the ground plane (`col` is then null), or null on
 *   a miss.
 */
export function rayWorld(
  colliders: readonly object[],
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxT: number,
  skipCollider: object | null = null,
  out: { t: number; col: object | null; ground: boolean } | null = null,
): { t: number; col: object | null; ground: boolean } | null {
  let bestT = maxT
  let best = null
  for (let k = 0; k < colliders.length; k++) {
    const c = colliders[k]
    if (!c.alive) continue
    if (c === skipCollider) continue
    const t = rayAABB(ox, oy, oz, dx, dy, dz, c)
    if (t >= 0 && t < bestT) {
      bestT = t
      best = c
    }
  }
  if (dy < 0) {
    const tg = (GROUND_Y - oy) / dy
    if (tg > 0 && tg < bestT) return fill(out, tg, null, true)
  }
  return best !== null ? fill(out, bestT, best, false) : null
}

/**
 * Ray versus enemy cylinders (legacy `rayEnemies`). The world never owns
 * enemies: the caller passes plain enemy views (`{ x, y, z, radius, height }`,
 * optional `dead` flag) and the optional ignore list. The cylinder is vertical
 * and the hit is rejected when the ray crosses the cylinder outside its
 * `[y, y + height]` band.
 *
 * @param {readonly object[]} enemies Candidate enemy views.
 * @param {number} ox
 * @param {number} oy
 * @param {number} oz
 * @param {number} dx
 * @param {number} dy
 * @param {number} dz
 * @param {number} maxT Maximum distance.
 * @param {readonly object[]|null} [ignore] Enemies to skip.
 * @param {{ t: number, e: object }|null} [out]
 * @returns {{ t: number, e: object }|null} Nearest hit or null.
 */
export function rayEnemies(
  enemies: readonly object[],
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxT: number,
  ignore: readonly object[] | null = null,
  out: { t: number; e: object } | null = null,
): { t: number; e: object } | null {
  let bestT = maxT
  let best = null
  for (const e of enemies) {
    if (e.dead === true) continue
    if (ignore !== null && ignore !== undefined && ignore.includes(e)) continue
    const ex = e.x - ox
    const ez = e.z - oz
    const a = dx * dx + dz * dz
    if (a < RAY_EPSILON) continue
    const b = -2 * (ex * dx + ez * dz)
    const c = ex * ex + ez * ez - e.radius * e.radius
    const discriminant = b * b - 4 * a * c
    if (discriminant < 0) continue
    const root = Math.sqrt(discriminant)
    let t1 = (-b - root) / (2 * a)
    const t2 = (-b + root) / (2 * a)
    if (t2 < 0) continue
    if (t1 < 0) t1 = 0
    const y = oy + dy * t1
    if (y < e.y || y > e.y + e.height) continue
    if (t1 < bestT) {
      bestT = t1
      best = e
    }
  }
  return best !== null ? fillEnemy(out, bestT, best) : null
}

/**
 * Colliders of one kind, in collection order (category-filtered query).
 *
 * @param {readonly object[]} colliders
 * @param {string} kind Legacy collider kind (`wall`, `roof`, `border`, `prop`…).
 * @returns {object[]} Fresh array of the matching colliders.
 */
export function collidersOfKind(colliders: readonly object[], kind: string): object[] {
  const matches = []
  for (let k = 0; k < colliders.length; k++) {
    if (colliders[k].kind === kind) matches.push(colliders[k])
  }
  return matches
}

/**
 * World boundary check: true when `(x, z)` lies inside the playable square
 * shrunk by `margin` on every side (legacy `HALF - 3` free-spot rule when
 * `margin` is 3, `HALF - 4` generation guard when `margin` is 4).
 *
 * @param {number} x
 * @param {number} z
 * @param {number} [margin] Distance kept from the border, in world units.
 * @returns {boolean}
 */
export function isInsideWorldBounds(
  x: number,
  z: number,
  margin: number = 0,
  halfExtent = WORLD_HALF_EXTENT,
): boolean {
  const limit = halfExtent - margin
  return !(Math.abs(x) > limit || Math.abs(z) > limit)
}
