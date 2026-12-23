import { describe, expect, it } from 'vitest'

import { WORLD_HALF_EXTENT } from '../world-constants.ts'
import { Collider } from './collider.ts'
import {
  GROUND_Y,
  INSIDE_EPSILON,
  SUPPORT_BAND_ABOVE,
  SUPPORT_BAND_BELOW,
  VERTICAL_STEP,
  VERTICAL_TOP_MARGIN,
  collideCircle,
  collidersOfKind,
  isInsideWorldBounds,
  rayAABB,
  rayEnemies,
  rayWorld,
} from './collision-queries.ts'

function makeCollider(overrides = {}) {
  return new Collider({
    minx: 1,
    maxx: 3,
    miny: 0,
    maxy: 2,
    minz: 1,
    maxz: 3,
    ...overrides,
  })
}

function makeEnemy(overrides = {}) {
  return { id: 'enemy-1', x: 0, y: 0, z: 5, radius: 1, height: 2, ...overrides }
}

describe('collision tolerances', () => {
  it('keeps the legacy thresholds as named constants', () => {
    expect(SUPPORT_BAND_BELOW).toBe(0.45)
    expect(SUPPORT_BAND_ABOVE).toBe(0.35)
    expect(VERTICAL_STEP).toBe(0.32)
    expect(VERTICAL_TOP_MARGIN).toBe(0.05)
    expect(INSIDE_EPSILON).toBe(1e-8)
    expect(GROUND_Y).toBe(0)
  })
})

describe('collideCircle', () => {
  it('reports a hit when the circle overlaps a box', () => {
    const box = makeCollider()
    const pos = { x: 0.5, z: 2 }
    const result = collideCircle([box], pos, 0.6, 0.1, 1.7)
    expect(result).toEqual({ hit: true, support: null })
    expect(pos).toEqual({ x: 0.5, z: 2 })
  })

  it('reports a miss when the circle stays clear of the box', () => {
    const box = makeCollider()
    const result = collideCircle([box], { x: 0, z: 2 }, 0.6, 0.1, 1.7)
    expect(result).toEqual({ hit: false, support: null })
  })

  it('ignores a circle that only touches the edge', () => {
    const box = makeCollider()
    const result = collideCircle([box], { x: 0.4, z: 2 }, 0.6, 0.1, 1.7)
    expect(result.hit).toBe(false)
  })

  it('ignores colliders that are dead or not solid', () => {
    const dead = makeCollider({ alive: false })
    const ghost = makeCollider({ solid: false })
    const result = collideCircle([dead, ghost], { x: 2, z: 2 }, 0.6, 0.1, 1.7)
    expect(result).toEqual({ hit: false, support: null })
  })

  it('skips boxes outside the broad phase', () => {
    const farX = makeCollider({ minx: 10, maxx: 12 })
    const farZ = makeCollider({ minz: 10, maxz: 12 })
    expect(
      collideCircle([farX, farZ], { x: 0.5, z: 2 }, 0.6, 0.1, 1.7).hit,
    ).toBe(false)
  })

  it('filters boxes above the body height', () => {
    const high = makeCollider({ miny: 1.8, maxy: 3 })
    const result = collideCircle([high], { x: 2, z: 2 }, 0.6, 0, 1.7)
    expect(result).toEqual({ hit: false, support: null })
  })

  it('filters boxes whose bottom sits above the body', () => {
    const shelf = makeCollider({ miny: 1.5, maxy: 3 })
    const result = collideCircle([shelf], { x: 2, z: 2 }, 0.6, 0, 0.5)
    expect(result).toEqual({ hit: false, support: null })
    // A body tall enough to reach the shelf is blocked by it.
    expect(collideCircle([shelf], { x: 2, z: 2 }, 0.6, 0, 1.7).hit).toBe(true)
  })

  describe('support detection', () => {
    it('detects a box under the feet inside the support band', () => {
      const box = makeCollider({ maxy: 2 })
      for (const feetY of [2 - SUPPORT_BAND_BELOW, 2, 2 + SUPPORT_BAND_ABOVE]) {
        const result = collideCircle([box], { x: 2, z: 2 }, 0.6, feetY, 1.7)
        expect(result).toEqual({ hit: false, support: 2 })
      }
    })

    it('stops detecting support below the band', () => {
      const box = makeCollider({ maxy: 2, miny: 0 })
      const feetY = 2 - SUPPORT_BAND_BELOW - 0.001
      const result = collideCircle([box], { x: 2, z: 2 }, 0.6, feetY, 1.7)
      expect(result.support).toBeNull()
      expect(result.hit).toBe(true)
    })

    it('stops detecting support above the band', () => {
      const box = makeCollider({ maxy: 2, miny: 0 })
      const feetY = 2 + SUPPORT_BAND_ABOVE + 0.001
      const result = collideCircle([box], { x: 2, z: 2 }, 0.6, feetY, 1.7)
      expect(result).toEqual({ hit: false, support: null })
    })

    it('treats a low box as a step instead of a blocker', () => {
      const step = makeCollider({ miny: 0, maxy: 0.3 })
      const result = collideCircle([step], { x: 2, z: 2 }, 0.6, 0, 1.7)
      expect(result).toEqual({ hit: false, support: 0.3 })
    })

    it('keeps the highest supporting top', () => {
      const lower = makeCollider({ miny: 0, maxy: 1.9 })
      const higher = makeCollider({ miny: 0, maxy: 2 })
      const feetY = 1.9
      expect(
        collideCircle([lower, higher], { x: 2, z: 2 }, 0.6, feetY, 1.7).support,
      ).toBe(2)
      expect(
        collideCircle([higher, lower], { x: 2, z: 2 }, 0.6, feetY, 1.7).support,
      ).toBe(2)
    })

    it('does not report a hit when standing on a box', () => {
      const box = makeCollider({ miny: 0, maxy: 2 })
      const result = collideCircle([box], { x: 2, z: 2 }, 0.6, 2, 1.7)
      expect(result).toEqual({ hit: false, support: 2 })
    })
  })

  describe('resolution', () => {
    it('pushes the circle out along the overlap normal', () => {
      const box = makeCollider()
      const pos = { x: 0.5, z: 2 }
      const result = collideCircle([box], pos, 0.6, 0.1, 1.7, true)
      expect(result.hit).toBe(true)
      expect(pos.x).toBeCloseTo(0.4, 12)
      expect(pos.z).toBe(2)
    })

    it('pushes diagonally out of a corner', () => {
      const box = makeCollider()
      const pos = { x: 0.7, z: 0.7 }
      collideCircle([box], pos, 0.6, 0.1, 1.7, true)
      const distance = Math.hypot(pos.x - 1, pos.z - 1)
      expect(distance).toBeCloseTo(0.6, 12)
      expect(pos.x).toBeLessThan(1)
      expect(pos.z).toBeLessThan(1)
    })

    it('pushes a centre inside the box to the nearest face', () => {
      const box = makeCollider()
      const nearLeft = { x: 1.2, z: 2 }
      collideCircle([box], nearLeft, 0.6, 0.1, 1.7, true)
      expect(nearLeft).toEqual({ x: 0.4, z: 2 })

      const nearRight = { x: 2.9, z: 1.1 }
      collideCircle([box], nearRight, 0.6, 0.1, 1.7, true)
      expect(nearRight).toEqual({ x: 3.6, z: 1.1 })

      const nearFront = { x: 2, z: 1.1 }
      collideCircle([box], nearFront, 0.6, 0.1, 1.7, true)
      expect(nearFront).toEqual({ x: 2, z: 0.4 })

      const nearBack = { x: 2, z: 2.9 }
      collideCircle([box], nearBack, 0.6, 0.1, 1.7, true)
      expect(nearBack).toEqual({ x: 2, z: 3.6 })
    })

    it('does not resolve when doResolve is false', () => {
      const box = makeCollider()
      const pos = { x: 1.2, z: 2 }
      collideCircle([box], pos, 0.6, 0.1, 1.7, false)
      expect(pos).toEqual({ x: 1.2, z: 2 })
    })
  })

  it('fills a caller-provided result object instead of allocating', () => {
    const box = makeCollider()
    const out = { hit: true, support: 5 }
    const result = collideCircle(
      [box],
      { x: 0.5, z: 2 },
      0.6,
      0.1,
      1.7,
      false,
      out,
    )
    expect(result).toBe(out)
    expect(out).toEqual({ hit: true, support: null })
  })

  it('resets a reused result object on a miss', () => {
    const out = { hit: true, support: 5 }
    const result = collideCircle([], { x: 0, z: 0 }, 0.6, 0.1, 1.7, false, out)
    expect(result).toBe(out)
    expect(out).toEqual({ hit: false, support: null })
  })

  it('handles multiple colliders in emission order', () => {
    const first = makeCollider({ minx: 0.5, maxx: 2.5 })
    const second = makeCollider({ minx: 1, maxx: 3 })
    const result = collideCircle(
      [first, second],
      { x: 0.2, z: 2 },
      0.6,
      0.1,
      1.7,
      true,
    )
    expect(result.hit).toBe(true)
  })
})

describe('rayAABB', () => {
  const box = makeCollider()

  it('hits an axis-aligned box along X, Y and Z', () => {
    expect(rayAABB(0, 1, 2, 1, 0, 0, box)).toBe(1)
    expect(rayAABB(2, 1, 0, 0, 0, 1, box)).toBe(1)
    expect(rayAABB(2, 5, 2, 0, -1, 0, box)).toBe(3)
    expect(rayAABB(2, -4, 2, 0, 1, 0, box)).toBe(4)
    expect(rayAABB(6, 1, 2, -1, 0, 0, box)).toBe(3)
  })

  it('returns zero when the ray starts inside the box', () => {
    expect(rayAABB(2, 1, 2, 1, 0, 0, box)).toBe(0)
    expect(rayAABB(2, 1, 2, 0, 0, -1, box)).toBe(0)
  })

  it('returns -1 when the box is only behind the ray', () => {
    expect(rayAABB(5, 1, 2, 1, 0, 0, box)).toBe(-1)
    expect(rayAABB(2, 1, 8, 0, 0, 1, box)).toBe(-1)
  })

  it('returns -1 on a miss', () => {
    expect(rayAABB(0, 1, 2, 0, 1, 0, box)).toBe(-1)
    expect(rayAABB(0, 1, 2, 1, 3, 0, box)).toBe(-1)
    expect(rayAABB(0, 1, 2, -1, 0, 0, box)).toBe(-1)
  })

  it('checks parallel rays that start outside each slab', () => {
    expect(rayAABB(0, 1, 2, 0, 0, 1, box)).toBe(-1)
    expect(rayAABB(2, 5, 2, 1, 0, 0, box)).toBe(-1)
    expect(rayAABB(2, 1, 0, 1, 0, 0, box)).toBe(-1)
  })
})

describe('rayWorld', () => {
  function pair() {
    const near = makeCollider({ minx: 1, maxx: 3 })
    const far = makeCollider({ minx: 4, maxx: 6 })
    return { near, far, colliders: [far, near] }
  }

  it('returns the nearest collider hit', () => {
    const { near, colliders } = pair()
    expect(rayWorld(colliders, 0, 1, 2, 1, 0, 0, 10)).toEqual({
      t: 1,
      col: near,
      ground: false,
    })
  })

  it('skips the collider passed as skipCollider', () => {
    const { near, far, colliders } = pair()
    expect(rayWorld(colliders, 0, 1, 2, 1, 0, 0, 10, near)).toEqual({
      t: 4,
      col: far,
      ground: false,
    })
  })

  it('ignores dead colliders', () => {
    const { near, far, colliders } = pair()
    near.setAlive(false)
    expect(rayWorld(colliders, 0, 1, 2, 1, 0, 0, 10)).toEqual({
      t: 4,
      col: far,
      ground: false,
    })
  })

  it('caps the hit distance with maxT', () => {
    const { colliders } = pair()
    expect(rayWorld(colliders, 0, 1, 2, 1, 0, 0, 1)).toBeNull()
    expect(rayWorld(colliders, 0, 1, 2, 1, 0, 0, 4)?.t).toBe(1)
    expect(rayWorld(colliders, 7, 1, 2, 1, 0, 0, 4)).toBeNull()
  })

  it('hits the ground plane when the ray goes down and nothing is closer', () => {
    expect(rayWorld([], 0, 5, 0, 0, -1, 0, 10)).toEqual({
      t: 5,
      col: null,
      ground: true,
    })
  })

  it('prefers a closer collider over the ground plane', () => {
    const box = makeCollider({
      minx: -1,
      maxx: 1,
      minz: -1,
      maxz: 1,
      miny: 3,
      maxy: 4,
    })
    expect(rayWorld([box], 0, 5, 0, 0, -1, 0, 10)).toEqual({
      t: 1,
      col: box,
      ground: false,
    })
  })

  it('prefers the ground plane when the collider is not on the downward path', () => {
    const box = makeCollider({
      minx: -1,
      maxx: 1,
      minz: -1,
      maxz: 1,
      miny: 10,
      maxy: 12,
    })
    expect(rayWorld([box], 0, 5, 0, 0, -1, 0, 20)).toEqual({
      t: 5,
      col: null,
      ground: true,
    })
  })

  it('never hits the ground when the ray does not go down or starts on it', () => {
    expect(rayWorld([], 0, 5, 0, 0, 0, 1, 10)).toBeNull()
    expect(rayWorld([], 0, 0, 0, 0, -1, 0, 10)).toBeNull()
    expect(rayWorld([], 0, 5, 0, 0, 1, 0, 10)).toBeNull()
  })

  it('returns null on a miss', () => {
    const { colliders } = pair()
    expect(rayWorld(colliders, 0, 10, 2, 1, 0, 0, 10)).toBeNull()
  })

  it('fills a caller-provided result object', () => {
    const { near, colliders } = pair()
    const out = { t: 0, col: null, ground: false }
    const result = rayWorld(colliders, 0, 1, 2, 1, 0, 0, 10, null, out)
    expect(result).toBe(out)
    expect(out).toEqual({ t: 1, col: near, ground: false })
  })
})

describe('rayEnemies', () => {
  it('hits a vertical enemy cylinder', () => {
    const enemy = makeEnemy()
    expect(rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 20)).toEqual({
      t: 4,
      e: enemy,
    })
  })

  it('returns the nearest enemy hit', () => {
    const near = makeEnemy({ id: 'near', z: 4 })
    const far = makeEnemy({ id: 'far', z: 8 })
    expect(rayEnemies([far, near], 0, 1, 0, 0, 0, 1, 20)).toEqual({
      t: 3,
      e: near,
    })
  })

  it('rejects a hit outside the vertical band', () => {
    const enemy = makeEnemy()
    expect(rayEnemies([enemy], 0, 2.5, 0, 0, 0, 1, 20)).toBeNull()
    expect(rayEnemies([enemy], 0, -0.5, 0, 0, 0, 1, 20)).toBeNull()
  })

  it('hits a flying enemy when the ray climbs into its band', () => {
    const flying = makeEnemy({ y: 3, height: 1 })
    expect(rayEnemies([flying], 0, 1, 0, 0, 0, 1, 20)).toBeNull()
    expect(rayEnemies([flying], 0, 1, 0, 0, 0.5, 1, 20)).toEqual({
      t: 4,
      e: flying,
    })
  })

  it('honours the ignore list', () => {
    const first = makeEnemy({ id: 'first', z: 5 })
    const second = makeEnemy({ id: 'second', z: 8 })
    expect(rayEnemies([first, second], 0, 1, 0, 0, 0, 1, 20, [first])).toEqual({
      t: 7,
      e: second,
    })
    expect(
      rayEnemies([first, second], 0, 1, 0, 0, 0, 1, 20, [first, second]),
    ).toBeNull()
  })

  it('skips dead enemies', () => {
    const dead = makeEnemy({ dead: true })
    expect(rayEnemies([dead], 0, 1, 0, 0, 0, 1, 20)).toBeNull()
  })

  it('caps the hit distance with maxT', () => {
    const enemy = makeEnemy()
    expect(rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 4)).toBeNull()
    expect(rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 4.0001)?.t).toBeCloseTo(4, 12)
  })

  it('returns zero when the ray starts inside the cylinder', () => {
    const enemy = makeEnemy()
    expect(rayEnemies([enemy], 0, 1, 5, 0, 0, 1, 20)).toEqual({
      t: 0,
      e: enemy,
    })
  })

  it('ignores enemies behind the ray, misses and vertical rays', () => {
    const enemy = makeEnemy({ z: -5 })
    expect(rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 20)).toBeNull()
    const beside = makeEnemy({ x: 2 })
    expect(rayEnemies([beside], 0, 1, 0, 0, 0, 1, 20)).toBeNull()
    expect(rayEnemies([makeEnemy()], 0, 1, 0, 0, 1, 0, 20)).toBeNull()
  })

  it('fills a caller-provided result object', () => {
    const enemy = makeEnemy()
    const out = { t: 0, e: makeEnemy() }
    const result = rayEnemies([enemy], 0, 1, 0, 0, 0, 1, 20, null, out)
    expect(result).toBe(out)
    expect(out).toEqual({ t: 4, e: enemy })
  })
})

describe('collidersOfKind', () => {
  it('returns the colliders of one kind in collection order', () => {
    const wallA = makeCollider({ kind: 'wall' })
    const prop = makeCollider({ kind: 'prop' })
    const wallB = makeCollider({ kind: 'wall' })
    expect(collidersOfKind([wallA, prop, wallB], 'wall')).toEqual([
      wallA,
      wallB,
    ])
    expect(collidersOfKind([wallA, prop, wallB], 'roof')).toEqual([])
  })
})

describe('isInsideWorldBounds', () => {
  it('accepts points inside the world and rejects points outside', () => {
    expect(isInsideWorldBounds(0, 0)).toBe(true)
    expect(isInsideWorldBounds(WORLD_HALF_EXTENT, -WORLD_HALF_EXTENT)).toBe(
      true,
    )
    expect(isInsideWorldBounds(WORLD_HALF_EXTENT + 0.01, 0)).toBe(false)
    expect(isInsideWorldBounds(0, -WORLD_HALF_EXTENT - 0.01)).toBe(false)
  })

  it('applies the legacy margin rules', () => {
    expect(isInsideWorldBounds(WORLD_HALF_EXTENT - 3, 0, 3)).toBe(true)
    expect(isInsideWorldBounds(WORLD_HALF_EXTENT - 2.99, 0, 3)).toBe(false)
    expect(
      isInsideWorldBounds(WORLD_HALF_EXTENT - 4, -WORLD_HALF_EXTENT + 4, 4),
    ).toBe(true)
    expect(isInsideWorldBounds(0, WORLD_HALF_EXTENT - 3.5, 4)).toBe(false)
  })
})
