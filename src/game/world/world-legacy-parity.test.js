import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'

import { THEMES } from '../data/themes.js'
import {
  COLLIDER_SNAPSHOT_FIELDS,
  compactOccupancy,
  createDrawRecorder,
  snapshotCollider,
} from './legacy-parity.test-helper.js'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.js'
import { WorldGenerator } from './world-generator.js'

/**
 * Legacy parity: every fixture under `__fixtures__/legacy-worlds/` is a JSON
 * snapshot produced by running the real legacy `genWorld()` (see
 * `scripts/legacy-world-fixtures.mjs`, regenerated with
 * `npm run fixtures:legacy-world`). This suite runs `WorldGenerator` with the
 * legacy building registry on the same seeds and compares what the migration
 * already owns: building kinds, order, positions and dimensions, colliders
 * (order, bounds, flags), chest spots, occupancy, spawn and the seeded draw
 * count / sequence hash (§8, §17, §21 of the legacy audit).
 *
 * The fixtures also snapshot what is not migrated yet:
 * - the four legacy border colliders (#14): filtered out of the collider
 *   comparison by `legacyBuildingColliders` until the #14 PR removes the
 *   filter, and covered by an explicit `it.todo`;
 * - the seven legacy props (#9): their lists and the RNG state at the end of
 *   the legacy `genWorld` are kept in the fixture, covered by `it.todo`.
 */

/** Bounds tolerance in world units: the legacy builds boxes from centre and
 * size, the definition-based generator from bounds, so a few values differ by
 * 1 to 2 ulp of IEEE-754 rounding. Flags, kinds and counts are compared
 * exactly. */
const BOUNDS_TOLERANCE = 1e-9

const drawLog = vi.hoisted(() => ({ recorder: null }))

vi.mock('../core/rng.js', async (importOriginal) => {
  const actual = await importOriginal()
  class RecordingSeededRandom extends actual.SeededRandom {
    constructor(seed) {
      super(seed)
      const draw = this.next
      this.next = () => {
        const value = draw()
        drawLog.recorder?.record(value)
        return value
      }
    }
  }
  return { ...actual, SeededRandom: RecordingSeededRandom }
})

const FIXTURES_DIR = new URL('./__fixtures__/legacy-worlds/', import.meta.url)

const fixtures = readdirSync(FIXTURES_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => ({
    name,
    fixture: JSON.parse(readFileSync(new URL(name, FIXTURES_DIR), 'utf8')),
  }))

/**
 * Legacy colliders of the building phase without the four world border
 * colliders, which belong to #14 and are not on the base branch yet. Remove
 * this filter (and the `it.todo` below) when #14 is merged.
 */
function legacyBuildingColliders(fixture) {
  return fixture.colliders.filter((collider) => collider.kind !== 'border')
}

function generateRecorded(fixture) {
  const recorder = createDrawRecorder()
  drawLog.recorder = recorder
  try {
    const generation = new WorldGenerator({
      registry: createLegacyStructureRegistry(),
    }).generate(fixture.input)
    return { generation, rng: recorder.snapshot() }
  } finally {
    drawLog.recorder = null
  }
}

describe('world legacy parity fixtures', () => {
  it('commits a fixture set that covers the normalization cases and every theme', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(6)
    const ids = fixtures.map(({ fixture }) => fixture.id)
    expect(ids).toContain('default-empty')
    expect(ids).toContain('lowercase-long')
    expect(
      new Set(fixtures.map(({ fixture }) => fixture.theme)),
    ).toEqual(new Set(THEMES.map((theme) => theme.id)))
    for (const { fixture } of fixtures) {
      expect(fixture.seedStr.length).toBeGreaterThan(0)
      expect(fixture.occupancy).toHaveLength(64 * 64)
    }
  })

  it('snapshots the legacy border colliders before the buildings', () => {
    for (const { fixture } of fixtures) {
      const borders = fixture.colliders.filter(
        (collider) => collider.kind === 'border',
      )
      expect(borders).toHaveLength(4)
      expect(
        fixture.colliders.slice(0, 4).every((collider) => collider.kind === 'border'),
      ).toBe(true)
    }
  })

  it.each(fixtures.map(({ name, fixture }) => [`${fixture.id} (${name})`, fixture]))(
    'matches the legacy genWorld output for %s',
    (_label, fixture) => {
      const { generation, rng } = generateRecorded(fixture)

      // Seed and theme resolution.
      expect(generation.seedStr).toBe(fixture.seedStr)
      expect(generation.seed).toBe(fixture.seed)
      expect(generation.theme.id).toBe(fixture.theme)

      // Buildings: kinds, order, positions and dimensions.
      expect(generation.structures.map((structure) => structure.definitionId)).toEqual(
        fixture.builtKinds,
      )
      expect(
        generation.structures.map((structure) => ({
          kind: structure.definitionId,
          cx: structure.position.x,
          cz: structure.position.z,
          w: structure.dimensions.width,
          d: structure.dimensions.depth,
        })),
      ).toEqual(fixture.structures)

      // Colliders: count, order, bounds and flags.
      const expectedColliders = legacyBuildingColliders(fixture)
      const actualColliders = generation.colliders
      expect(actualColliders.length).toBe(expectedColliders.length)
      for (let index = 0; index < expectedColliders.length; index += 1) {
        const expected = expectedColliders[index]
        const actual = snapshotCollider(actualColliders[index])
        for (const field of COLLIDER_SNAPSHOT_FIELDS) {
          if (typeof expected[field] === 'number') {
            expect(
              Math.abs(actual[field] - expected[field]),
              `collider ${index} (${expected.kind}) ${field}: ${actual[field]} vs ${expected[field]}`,
            ).toBeLessThanOrEqual(BOUNDS_TOLERANCE)
          } else {
            expect(
              actual[field],
              `collider ${index} (${expected.kind}) ${field}`,
            ).toBe(expected[field])
          }
        }
      }

      // Chest spots, spawn and occupancy grid.
      expect(generation.chestSpots.length).toBe(fixture.chestSpots.length)
      for (let index = 0; index < fixture.chestSpots.length; index += 1) {
        const expected = fixture.chestSpots[index]
        const actual = generation.chestSpots[index]
        expect(Math.abs(actual.x - expected.x)).toBeLessThanOrEqual(
          BOUNDS_TOLERANCE,
        )
        expect(Math.abs(actual.z - expected.z)).toBeLessThanOrEqual(
          BOUNDS_TOLERANCE,
        )
        expect(actual.inside).toBe(expected.inside)
      }
      expect(generation.spawn).toEqual(fixture.spawn)
      expect(compactOccupancy(generation.occupancy)).toBe(fixture.occupancy)

      // Draw order: same number of draws, same sequence, at the end of the
      // migrated building generation.
      expect(rng).toEqual(fixture.rng)
    },
  )

  // TODO(#14): remove the `legacyBuildingColliders` filter and this todo when
  // the border collider PR is merged; the four colliders must then be
  // compared first, before the building colliders.
  it.todo(
    'compares the four legacy border colliders (kind "border") first (#14)',
  )

  // TODO(#9): the seven legacy props are not migrated yet. The fixture keeps
  // their legacy lists and the RNG state at the end of genWorld, ready for the
  // #9 PR to compare prop placements, colliders and the final draw sequence.
  it.todo(
    'compares the seven legacy props and the end-of-genWorld draw sequence (#9)',
  )
})
