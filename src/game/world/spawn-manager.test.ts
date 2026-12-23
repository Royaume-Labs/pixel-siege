import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { SeededRandom } from '../core/rng.ts'
import {
  FREE_SPOT_BOUND_MARGIN,
  GENERATION_BOUND_MARGIN,
  SPAWN_ATTEMPTS,
  SPOT_RADIUS,
  SpawnManager,
  createEnemySpawnCandidates,
  isFreeSpot,
  randomFreeSpot,
} from './spawn-manager.ts'
import { WORLD_HALF_EXTENT } from './world-constants.ts'

function collider(overrides = {}) {
  return {
    minx: 0,
    maxx: 2,
    miny: 0,
    maxy: 3,
    minz: 0,
    maxz: 2,
    alive: true,
    solid: true,
    ...overrides,
  }
}

function sequenceRng(values: number[]) {
  const calls: number[] = []
  const rng = () => {
    const value = calls.length < values.length ? values[calls.length] : 0
    calls.push(value)
    return value
  }
  rng.calls = calls
  return rng
}

describe('isFreeSpot', () => {
  it('accepts a spot inside the free bounds when nothing blocks it', () => {
    expect(isFreeSpot([], 0, 0)).toBe(true)
    expect(isFreeSpot([], 10, -20)).toBe(true)
  })

  it('rejects a spot outside the legacy HALF - 3 boundary', () => {
    const limit = WORLD_HALF_EXTENT - FREE_SPOT_BOUND_MARGIN
    expect(limit).toBe(77)
    expect(isFreeSpot([], limit, 0)).toBe(true)
    expect(isFreeSpot([], 0, -limit)).toBe(true)
    expect(isFreeSpot([], limit + 0.001, 0)).toBe(false)
    expect(isFreeSpot([], 0, -limit - 0.001)).toBe(false)
    expect(isFreeSpot([], 0, limit + 0.001)).toBe(false)
  })

  it('blocks inside the r + 0.6 expanded collider and accepts outside it', () => {
    const box = collider({ minx: 0, maxx: 2, minz: 0, maxz: 2 })
    // Legacy strict inequality: x > minx - r - 0.6.
    expect(isFreeSpot([box], -1.2, 1)).toBe(false)
    expect(isFreeSpot([box], -1.3, 1)).toBe(true)
    expect(isFreeSpot([box], 1, 2 + 0.7 + 0.6)).toBe(true)
    expect(isFreeSpot([box], 1, 3.2)).toBe(false)
  })

  it('uses the given radius for the expansion margin', () => {
    const box = collider({ minx: 0, maxx: 2, minz: 0, maxz: 2 })
    expect(isFreeSpot([box], -1.4, 1, 0.9)).toBe(false)
    expect(isFreeSpot([box], -1.4, 1, 0.7)).toBe(true)
    expect(SPOT_RADIUS).toBe(0.7)
  })

  it('ignores dead, non-solid and low colliders', () => {
    const dead = collider({ alive: false })
    const ghost = collider({ solid: false })
    const low = collider({ maxy: 0.49 })
    expect(isFreeSpot([dead, ghost, low], 1, 1)).toBe(true)
    expect(isFreeSpot([collider({ maxy: 0.5 })], 1, 1)).toBe(false)
  })
})

describe('randomFreeSpot', () => {
  it('consumes two draws per attempt in the legacy order', () => {
    const origin = { x: 3, z: -4 }
    const rng = sequenceRng([0.25, 0.25])
    const spot = randomFreeSpot(rng, origin, 10, 20, () => true)

    const angle = 0.25 * Math.PI * 2
    const distance = 10 + (20 - 10) * Math.sqrt(0.25)
    expect(spot!.x).toBeCloseTo(origin.x + Math.cos(angle) * distance, 12)
    expect(spot!.z).toBeCloseTo(origin.z + Math.sin(angle) * distance, 12)
    expect(rng.calls).toEqual([0.25, 0.25])
  })

  it('retries with two new draws and returns the first accepted spot', () => {
    const origin = { x: 0, z: 0 }
    const rng = sequenceRng([0, 0, 0.5, 1])
    const seen: [number, number][] = []
    const spot = randomFreeSpot(rng, origin, 10, 20, (x, z) => {
      seen.push([x, z])
      return seen.length === 2
    })

    expect(seen).toHaveLength(2)
    // Attempt 1: a = 0, d = 10.
    expect(seen[0][0]).toBeCloseTo(10, 12)
    expect(seen[0][1]).toBeCloseTo(0, 12)
    // Attempt 2: a = PI, d = 20.
    expect(seen[1][0]).toBeCloseTo(-20, 12)
    expect(seen[1][1]).toBeCloseTo(0, 12)
    expect(spot!.x).toBeCloseTo(-20, 12)
    expect(spot!.z).toBeCloseTo(0, 12)
    expect(rng.calls).toHaveLength(4)
  })

  it('returns null after 200 rejected attempts, consuming 400 draws', () => {
    const rng = sequenceRng([])
    const spot = randomFreeSpot(rng, { x: 0, z: 0 }, 10, 20, () => false)
    expect(spot).toBeNull()
    expect(SPAWN_ATTEMPTS).toBe(200)
    expect(rng.calls).toHaveLength(400)
  })

  it('accepts a SeededRandom stream and keeps distances in range', () => {
    const stream = new SeededRandom(1234)
    for (let index = 0; index < 20; index++) {
      const spot = randomFreeSpot(stream, { x: 5, z: 5 }, 15, 34, () => true)
      const distance = Math.hypot(spot!.x - 5, spot!.z - 5)
      expect(distance).toBeGreaterThanOrEqual(15)
      expect(distance).toBeLessThanOrEqual(34)
    }
  })

  it('rejects an invalid RNG, origin or distance range', () => {
    expect(() =>
      // @ts-expect-error deliberately invalid input
      randomFreeSpot(null, { x: 0, z: 0 }, 0, 1, () => true),
    ).toThrow(/RNG/)
    expect(() =>
      randomFreeSpot(
        () => 0,
        // @ts-expect-error deliberately invalid input
        { x: 0 },
        0,
        1,
        () => true,
      ),
    ).toThrow(/origin/)
    expect(() =>
      randomFreeSpot(
        () => 0,
        { x: 0, z: 0 },
        20,
        10,
        () => true,
      ),
    ).toThrow(/max distance/)
    expect(() =>
      // @ts-expect-error deliberately invalid input
      randomFreeSpot(() => 0, { x: 0, z: 0 }, 10, 20, 'nope'),
    ).toThrow(/validator/)
  })
})

describe('SpawnManager', () => {
  it('exposes frozen copies of the spawn data', () => {
    const colliders: never[] = []
    const candidates = [{ x: 1, z: 2 }]
    const chestSpots = [{ x: 3, z: 4, inside: true }]
    const keyLocations = [{ id: 'plaza', x: 0, z: 0 }]
    const manager = new SpawnManager({
      colliders,
      spawn: { x: 0, z: 0 },
      enemySpawnCandidates: candidates,
      chestSpots,
      keyLocations,
    })

    candidates[0].x = 99
    expect(manager.enemySpawnCandidates).toEqual([{ x: 1, z: 2 }])
    expect(manager.chestSpots).toEqual([{ x: 3, z: 4, inside: true }])
    expect(manager.keyLocations).toEqual([{ id: 'plaza', x: 0, z: 0 }])
    expect(manager.spawn).toEqual({ x: 0, z: 0 })
    expect(Object.isFrozen(manager.spawn)).toBe(true)
    expect(Object.isFrozen(manager.enemySpawnCandidates)).toBe(true)
    expect(Object.isFrozen(manager.enemySpawnCandidates[0])).toBe(true)
    expect(Object.isFrozen(manager.chestSpots[0])).toBe(true)
    expect(Object.isFrozen(manager.keyLocations[0])).toBe(true)
  })

  it('defaults to an empty spawn data set', () => {
    const manager = new SpawnManager()
    expect(manager.spawn).toEqual({ x: 0, z: 0 })
    expect(manager.enemySpawnCandidates).toEqual([])
    expect(manager.chestSpots).toEqual([])
    expect(manager.keyLocations).toEqual([])
    expect(manager.isFreeSpot(0, 0)).toBe(true)
  })

  it('reads the live collider collection for its queries', () => {
    const colliders: {
      minx: number
      maxx: number
      miny: number
      maxy: number
      minz: number
      maxz: number
      alive: boolean
      solid: boolean
    }[] = []
    const manager = new SpawnManager({ colliders })
    expect(manager.isFreeSpot(1, 1)).toBe(true)
    colliders.push(collider())
    expect(manager.isFreeSpot(1, 1)).toBe(false)
    colliders.splice(0, 1)
    expect(manager.isFreeSpot(1, 1)).toBe(true)
  })

  it('lookup mirrors the legacy randomFreeSpot over its colliders', () => {
    const manager = new SpawnManager({
      colliders: [collider({ minx: -2, maxx: 2, minz: -2, maxz: 2 })],
    })
    // Centre collider blocks the spawn area; attempt 1 lands at
    // (lerp(10, 20, sqrt(0.5)), 0) and is accepted.
    const rng = sequenceRng([0, 0.5])
    const spot = manager.randomFreeSpot(rng, { x: 0, z: 0 }, 10, 20)
    expect(spot!.x).toBeCloseTo(10 + 10 * Math.sqrt(0.5), 12)
    expect(spot!.z).toBeCloseTo(0, 12)
    expect(manager.isFreeSpot(spot!.x, spot!.z)).toBe(true)
    expect(manager.isFreeSpot(0, 0)).toBe(false)
  })

  it('applies the boundary helpers with the legacy margins', () => {
    const manager = new SpawnManager()
    expect(FREE_SPOT_BOUND_MARGIN).toBe(3)
    expect(GENERATION_BOUND_MARGIN).toBe(4)
    expect(manager.isInsideBounds(WORLD_HALF_EXTENT - 3, 0)).toBe(true)
    expect(manager.isInsideBounds(WORLD_HALF_EXTENT - 2.9, 0)).toBe(false)
    expect(
      manager.isInsideBounds(
        WORLD_HALF_EXTENT - GENERATION_BOUND_MARGIN,
        0,
        GENERATION_BOUND_MARGIN,
      ),
    ).toBe(true)
    expect(
      manager.isInsideBounds(
        WORLD_HALF_EXTENT - GENERATION_BOUND_MARGIN + 0.01,
        0,
        GENERATION_BOUND_MARGIN,
      ),
    ).toBe(false)
  })
})

describe('createEnemySpawnCandidates', () => {
  it('is deterministic for a seed and differs across seeds', () => {
    const first = createEnemySpawnCandidates({
      seedStr: 'ROYAUME',
      colliders: [],
    })
    const second = createEnemySpawnCandidates({
      seedStr: 'ROYAUME',
      colliders: [],
    })
    const other = createEnemySpawnCandidates({
      seedStr: 'PIXEL',
      colliders: [],
    })
    expect(second).toEqual(first)
    expect(other).not.toEqual(first)
    expect(first).toHaveLength(24)
  })

  it('places every candidate in the wave ring and clear of colliders', () => {
    const colliders = [collider({ minx: -5, maxx: 5, minz: -5, maxz: 5 })]
    const candidates = createEnemySpawnCandidates({
      seedStr: 'ROYAUME',
      colliders,
    })
    expect(candidates.length).toBeGreaterThan(0)
    for (const spot of candidates) {
      const distance = Math.hypot(spot.x, spot.z)
      expect(distance).toBeGreaterThanOrEqual(15)
      expect(distance).toBeLessThanOrEqual(34)
      expect(isFreeSpot(colliders, spot.x, spot.z, SPOT_RADIUS)).toBe(true)
    }
  })

  it('returns an empty list when nothing is free and honours the count', () => {
    const blocked = collider({
      minx: -WORLD_HALF_EXTENT,
      maxx: WORLD_HALF_EXTENT,
      minz: -WORLD_HALF_EXTENT,
      maxz: WORLD_HALF_EXTENT,
    })
    expect(
      createEnemySpawnCandidates({ seedStr: 'ROYAUME', colliders: [blocked] }),
    ).toEqual([])
    expect(
      createEnemySpawnCandidates({
        seedStr: 'ROYAUME',
        colliders: [],
        count: 3,
      }),
    ).toHaveLength(3)
  })

  it('never uses Math.random()', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./spawn-manager.ts', import.meta.url)),
      'utf8',
    )
    expect(source).not.toMatch(/Math\.random\s*\(/)
  })
})
