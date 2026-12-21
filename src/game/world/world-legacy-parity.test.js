import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WorldGenerator } from './world-generator.js'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.js'

/**
 * Parity fixtures against the real legacy `genWorld` (§8, §17, §21).
 *
 * `scripts/legacy-world-fixtures.mjs` (`npm run fixtures:legacy-world`) runs the
 * frozen `legacy/pixel-siege-3d.html` world generation in a `node:vm` context
 * and records, per seed, what the legacy produced: structures, spawn, chest
 * spots, occupancy, colliders and the seeded draw stream (count + FNV-1a hash
 * of every drawn float). This test replays the same seeds through the migrated
 * `WorldGenerator` + legacy registry and compares both sides.
 *
 * The draw stream is tracked by wrapping `SeededRandom` (same FNV-1a hash over
 * the 64-bit float bits, low word then high word, as the fixture script) so a
 * single added, removed or moved draw fails the comparison.
 */

/**
 * State shared by the `SeededRandom` wrapper and the tests (hoisted so the
 * `vi.mock` factory can close over it). Hash contract: FNV-1a, offset
 * `2166136261`, prime `16777619`, one 32-bit word per step.
 */
const tracker = vi.hoisted(() => {
  const FNV_OFFSET_BASIS = 2166136261
  const FNV_PRIME = 16777619
  const buffer = new Float64Array(1)
  const words = new Uint32Array(buffer.buffer)
  const state = { count: 0, hash: FNV_OFFSET_BASIS >>> 0, active: null }

  /**
   * Only the first `SeededRandom` created after a reset is the legacy draw
   * stream. Derived streams (the enemy spawn candidates created from their own
   * `:enemy-spawn` stream) are not part of the legacy `genWorld` sequence.
   */
  function claim(instance) {
    if (state.active !== null) return false
    state.active = instance
    return true
  }

  function record(value) {
    state.count += 1
    buffer[0] = value
    state.hash = Math.imul(state.hash ^ words[0], FNV_PRIME)
    state.hash = Math.imul(state.hash ^ words[1], FNV_PRIME) >>> 0
  }

  function reset() {
    state.count = 0
    state.hash = FNV_OFFSET_BASIS >>> 0
    state.active = null
  }

  function snapshot() {
    return {
      drawCount: state.count,
      sequenceHash: state.hash.toString(16).padStart(8, '0'),
    }
  }

  return { state, claim, record, reset, snapshot }
})

vi.mock('../core/rng.js', async (importOriginal) => {
  const actual = await importOriginal()
  class TrackedSeededRandom extends actual.SeededRandom {
    constructor(seed = 0) {
      super(seed)
      const tracked = tracker.claim(this)
      const base = this.next
      this.next = () => {
        const value = base()
        if (tracked) tracker.record(value)
        return value
      }
    }
  }
  return { ...actual, SeededRandom: TrackedSeededRandom }
})

const FIXTURE_DIR = fileURLToPath(
  new URL('./__fixtures__/legacy-worlds', import.meta.url),
)

const FIXTURES = readdirSync(FIXTURE_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => ({
    name: name.replace(/\.json$/, ''),
    fixture: JSON.parse(readFileSync(join(FIXTURE_DIR, name), 'utf8')),
  }))

/** Legacy collider row order, one row per emitted collider. */
const COLLIDER_FIELDS = Object.freeze([
  'kind',
  'minx',
  'maxx',
  'miny',
  'maxy',
  'minz',
  'maxz',
  'alive',
  'solid',
  'hp',
  'maxhp',
  'destructible',
  'explosive',
  'score',
  'map',
])

/**
 * What the migration does not cover yet, kept as explicit named gaps so a
 * future issue turns each one into a real assertion instead of a silent skip.
 */
const NOT_MIGRATED = Object.freeze({
  props:
    'issue #9: the legacy accessory pass (barrels, crates, lamps) and its colliders',
  propDraws: 'issue #9: the seeded draws of the accessory pass',
})

function encodeCollider(collider) {
  return COLLIDER_FIELDS.map((field) => collider[field])
}

function encodeOccupancy(occupancy) {
  return Array.from(occupancy).join('')
}

/**
 * Compare the migrated colliders to the legacy rows. Paradigm and flags must
 * match exactly; the float bounds are the same arithmetic expressed in another
 * grouping (`x - width / 2 - growX` vs the legacy `hx` variables), so they can
 * differ by a few ulps and are compared with a 1e-9 absolute tolerance.
 */
function compareColliders(actual, expected) {
  expect(actual).toHaveLength(expected.length)
  for (const [index, collider] of actual.entries()) {
    const row = encodeCollider(collider)
    const legacy = expected[index]
    expect(row, `collider #${index} fields`).toHaveLength(legacy.length)
    for (const [fieldIndex, field] of COLLIDER_FIELDS.entries()) {
      const value = row[fieldIndex]
      const expectedValue = legacy[fieldIndex]
      if (typeof expectedValue === 'number') {
        expect(value, `collider #${index} (${row[0]}) ${field}`).toBeCloseTo(
          expectedValue,
          9,
        )
      } else {
        expect(value, `collider #${index} (${row[0]}) ${field}`).toBe(
          expectedValue,
        )
      }
    }
  }
}

describe('legacy world parity', () => {
  beforeEach(() => {
    tracker.reset()
  })

  it('covers the default seed, the empty input, a normalized input and every theme', () => {
    expect(FIXTURES.map((entry) => entry.name)).toEqual([
      'empty-input',
      'lowercase-long',
      'royaume',
      'theme-boreal',
      'theme-desert',
      'theme-neon',
      'theme-ruins',
      'theme-toxic',
    ])
  })

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: normalizes the seed, picks the theme and places the same structures',
    (_name, fixture) => {
      const generator = new WorldGenerator({
        registry: createLegacyStructureRegistry(),
      })
      tracker.reset()
      const generation = generator.generate(fixture.input)

      expect(generation.seedStr).toBe(fixture.seedStr)
      expect(generation.seed).toBe(fixture.seed)
      expect(generation.theme.id).toBe(fixture.theme)
      expect(generation.spawn).toEqual(fixture.spawn)

      expect(generation.structures.map((s) => s.metadata.legacyKind)).toEqual(
        fixture.builtKinds,
      )
      for (const [index, structure] of generation.structures.entries()) {
        const expected = fixture.structures[index]
        expect(structure.metadata.legacyKind).toBe(expected.kind)
        expect(structure.position.x).toBeCloseTo(expected.cx, 10)
        expect(structure.position.z).toBeCloseTo(expected.cz, 10)
        expect(structure.position.y).toBe(0)
        expect(structure.dimensions.width).toBeCloseTo(expected.w, 10)
        expect(structure.dimensions.depth).toBeCloseTo(expected.d, 10)
      }
    },
  )

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: places the same chest spots',
    (_name, fixture) => {
      const generator = new WorldGenerator({
        registry: createLegacyStructureRegistry(),
      })
      const generation = generator.generate(fixture.input)

      expect(generation.chestSpots).toHaveLength(fixture.chestSpots.length)
      for (const [index, spot] of generation.chestSpots.entries()) {
        expect(spot.x).toBeCloseTo(fixture.chestSpots[index].x, 10)
        expect(spot.z).toBeCloseTo(fixture.chestSpots[index].z, 10)
        expect(spot.inside).toBe(fixture.chestSpots[index].inside)
      }
    },
  )

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: ends the building pass on the same occupancy grid',
    (_name, fixture) => {
      const generator = new WorldGenerator({
        registry: createLegacyStructureRegistry(),
      })
      const generation = generator.generate(fixture.input)

      expect(encodeOccupancy(generation.occupancy)).toBe(
        fixture.occupancyAfterBuildings,
      )
    },
  )

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: draws the legacy floats, in the legacy order, up to the end of buildings',
    (_name, fixture) => {
      const generator = new WorldGenerator({
        registry: createLegacyStructureRegistry(),
      })
      tracker.reset()
      generator.generate(fixture.input)

      expect(tracker.snapshot()).toEqual(fixture.rng.afterBuildings)
    },
  )

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: emits the border and building colliders in the legacy order',
    (_name, fixture) => {
      const generator = new WorldGenerator({
        registry: createLegacyStructureRegistry(),
      })
      const generation = generator.generate(fixture.input)

      const buildingEnd = fixture.sections.buildings[1]
      expect(fixture.sections.border).toEqual([0, 4])
      expect(fixture.sections.buildings[0]).toBe(4)
      compareColliders(
        generation.colliders,
        fixture.colliders.slice(0, buildingEnd),
      )
    },
  )

  it.each(FIXTURES.map((entry) => [entry.name, entry.fixture]))(
    '%s: keeps the legacy prop colliders for the future accessory pass',
    (name, fixture) => {
      // The accessory pass is issue #9. The legacy fixture stores its
      // colliders and their draw stream; the generator must not emit any of
      // them yet, and the legacy data stays recorded for that issue.
      const propRows = fixture.colliders.slice(fixture.sections.buildings[1])
      expect(
        propRows.some((row) => row[0] === 'border' || row[0] === 'wall'),
      ).toBe(false)
      expect(fixture.rng.drawCount).toBeGreaterThan(
        fixture.rng.afterBuildings.drawCount,
      )
      void name
      void NOT_MIGRATED
    },
  )

  it.todo(
    `matches the legacy prop colliders and prop lists (${NOT_MIGRATED.props})`,
  )

  it.todo(
    `consumes the legacy accessory draws up to fixture.rng.drawCount (${NOT_MIGRATED.propDraws})`,
  )
})
