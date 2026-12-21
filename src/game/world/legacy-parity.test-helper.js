/**
 * Helpers shared by the legacy world parity fixtures
 * (`scripts/legacy-world-fixtures.mjs`) and their test
 * (`world-legacy-parity.test.js`): deterministic hashing of the seeded random
 * draw sequence and normalization of the snapshots compared between the
 * legacy `genWorld()` and `WorldGenerator`.
 *
 * Nothing here is game logic: the file is never imported by the game.
 */

const FNV_OFFSET_BASIS = 2166136261
const FNV_PRIME = 16777619
const FLOAT_BUFFER = new Float64Array(1)
const FLOAT_WORDS = new Uint32Array(FLOAT_BUFFER.buffer)

/**
 * Collider fields compared between the legacy `worldBox` / prop colliders and
 * the generated colliders, in the order they are written in the fixtures.
 * The legacy `mesh` reference and the new `structureId` are deliberately left
 * out: one is a Three.js object, the other an identifier of the new model.
 */
export const COLLIDER_SNAPSHOT_FIELDS = Object.freeze([
  'minx',
  'maxx',
  'miny',
  'maxy',
  'minz',
  'maxz',
  'kind',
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
 * Record every value drawn from the seeded generator and hash the sequence
 * with FNV-1a over the exact IEEE-754 bits of each draw.
 *
 * A recorder exposes `record(value)` (called for every base draw, whatever
 * the method that produced it), `snapshot()` (current draw count and hash in
 * the fixture shape) and `reset()`.
 *
 * @returns {{ record: (value: number) => void, snapshot: () => { draws: number, sequenceHash: string }, reset: () => void }}
 */
export function createDrawRecorder() {
  let draws = 0
  let hash = FNV_OFFSET_BASIS >>> 0

  const freshHash = () => FNV_OFFSET_BASIS >>> 0

  return {
    record(value) {
      FLOAT_BUFFER[0] = value
      for (const word of FLOAT_WORDS) {
        hash = Math.imul(hash ^ word, FNV_PRIME) >>> 0
      }
      draws += 1
    },
    snapshot() {
      return {
        draws,
        sequenceHash: hash.toString(16).padStart(8, '0'),
      }
    },
    reset() {
      draws = 0
      hash = freshHash()
    },
  }
}

/**
 * Reduce a collider to the compared fields, in a stable key order.
 *
 * @param {object} collider Legacy or generated collider.
 * @returns {object}
 */
export function snapshotCollider(collider) {
  const snapshot = {}
  for (const field of COLLIDER_SNAPSHOT_FIELDS) snapshot[field] = collider[field]
  return snapshot
}

/**
 * @param {object[]} colliders
 * @returns {object[]}
 */
export function snapshotColliders(colliders) {
  return colliders.map(snapshotCollider)
}

/**
 * Compact encoding of the occupancy grid: one digit per cell (`0` free,
 * `1` structure, `2` accessory, `3` road or plaza), row by row, `i` varying
 * fastest (legacy `j * MAP + i` index).
 *
 * @param {Int8Array|number[]} occupancy
 * @returns {string}
 */
export function compactOccupancy(occupancy) {
  let encoded = ''
  for (const cell of occupancy) encoded += String(cell)
  return encoded
}
