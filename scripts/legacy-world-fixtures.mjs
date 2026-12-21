/**
 * Dev script (not shipped): regenerate the legacy world-parity fixtures.
 *
 *   npm run fixtures:legacy-world
 *
 * It reads `legacy/pixel-siege-3d.html` without modifying it, extracts the
 * world-generation code of the legacy game (seed, theme, the `WORLD` section
 * from `const T=2.5, MAP=64` to `tileRoad`) and evaluates it in a `node:vm`
 * context with a minimal THREE / DOM stub, so the real legacy `genWorld()` is
 * what produces the fixtures under `src/game/world/__fixtures__/legacy-worlds/`.
 *
 * The stub never changes arithmetic or a seeded draw:
 * - `THREE` / `MAT` / `EMIT` / `BOXG` / `scene` only record nothing visible;
 * - `applyTheme`, `makeGroundTexture` and `prerenderMinimap` are no-ops;
 * - `Math.random` is replaced inside the vm only with a fixed function, since
 *   the legacy uses it for colours only (`shadeHex` in `buildWallSide`,
 *   `MOC_rngWood`), never through the seeded stream;
 * - `makeRng` is wrapped to count the seeded draws and hash the drawn
 *   sequence (FNV-1a over the 64-bit float representation of every draw).
 *
 * The one hook added to the legacy source is a snapshot call placed right
 * after the building loop and before the accessory pass (`__onBuildingsDone`):
 * it records where the building colliders end, the occupancy grid and the
 * seeded draw count / hash the generator has to reproduce today (the props
 * from #9 are not migrated yet).
 *
 * Fixture layout (one JSON file per input):
 * - `input`: raw seed input submitted to `genWorld`;
 * - `seedStr`, `seed`, `theme`: what the legacy normalized and derived;
 * - `builtKinds`, `structures`: legacy building pool order and `WORLD.structures`;
 * - `spawn`, `chestSpots`;
 * - `occupancy`: final grid (`64 × 64` row-major, one digit per tile);
 * - `occupancyAfterBuildings`: grid right after the building loop;
 * - `sections`: collider index ranges (`border`, `buildings`, `props`);
 * - `colliders`: legacy colliders in emission order, compact 15-element rows
 *   `[kind, minx, maxx, miny, maxy, minz, maxz, alive, solid, hp, maxhp,
 *   destructible, explosive, score, map]`;
 * - `props`: the legacy prop lists (`barrels`, `crates`, `lamps`);
 * - `rng`: seeded draw count and sequence hash after `genWorld` returned
 *   (`drawCount`, `sequenceHash`), plus the same pair right after the building
 *   loop (`afterBuildings`) — the point where the migrated generator stops
 *   today, before the props (#9) draw their placement.
 */

import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import { Color } from 'three'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const LEGACY_PATH = join(ROOT, 'legacy', 'pixel-siege-3d.html')
const OUTPUT_DIR = join(
  ROOT,
  'src',
  'game',
  'world',
  '__fixtures__',
  'legacy-worlds',
)

/**
 * Fixed seeds of the parity fixtures: the default seed, the empty input, a
 * lowercase input longer than 16 characters (normalization), and one seed per
 * theme of the legacy `THEMES` table (`theme-ruins` is not `ROYAUME`).
 */
const FIXTURE_SEEDS = Object.freeze([
  { name: 'royaume', input: 'ROYAUME' },
  { name: 'empty-input', input: '' },
  { name: 'lowercase-long', input: 'royaume-des-ombres-99' },
  { name: 'theme-ruins', input: 'TEMPETE' },
  { name: 'theme-desert', input: 'FORTERESSE' },
  { name: 'theme-neon', input: 'CITADELLE' },
  { name: 'theme-boreal', input: 'BASTION' },
  { name: 'theme-toxic', input: 'LANCE' },
])

/** Markers of the legacy slices the harness extracts. */
const SLICES = Object.freeze([
  ['const TAU=Math.PI*2;', 'const $=id=>document.getElementById(id);'],
  ['function mulberry32(a)', 'function makeNoise(rng)'],
  ['const THEMES=[', '/* ================= DIFFICULTÉ'],
  [
    'const T=2.5, MAP=64, HALF=MAP*T/2;',
    'function tileRoad(i){ return (i+0.5-MAP/2)*T; }',
    true,
  ],
])

/** Legacy anchor of the accessory pass, where the building snapshot is taken. */
const BUILDINGS_DONE_ANCHOR = '  // accessoires sur cases libres (occupation 0)'

function sliceLegacy(source, startMarker, endMarker, includeEnd = false) {
  const start = source.indexOf(startMarker)
  if (start === -1) throw new Error(`Legacy marker not found: ${startMarker}`)
  const end = source.indexOf(endMarker, start)
  if (end === -1) throw new Error(`Legacy marker not found: ${endMarker}`)
  const stop = includeEnd ? end + endMarker.length : end
  return source.slice(start, stop)
}

/** Minimal THREE stub: meshes only need position / scale / rotation / userData. */
class Vector3Stub {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x
    this.y = y
    this.z = z
  }

  set(x, y, z) {
    this.x = x
    this.y = y
    this.z = z
    return this
  }
}

class Object3DStub {
  constructor() {
    this.position = new Vector3Stub()
    this.scale = new Vector3Stub(1, 1, 1)
    this.rotation = new Vector3Stub()
    this.userData = {}
    this.children = []
  }

  add(child) {
    this.children.push(child)
    return this
  }

  remove(child) {
    this.children = this.children.filter((entry) => entry !== child)
    return this
  }
}

class MeshStub extends Object3DStub {
  constructor(geometry, material) {
    super()
    this.geometry = geometry
    this.material = material
  }
}

class GeometryStub {
  constructor(...args) {
    this.args = args
  }
}

const THREE_STUB = Object.freeze({
  Color,
  Group: Object3DStub,
  Mesh: MeshStub,
  BoxGeometry: GeometryStub,
  PlaneGeometry: GeometryStub,
  CylinderGeometry: GeometryStub,
  DodecahedronGeometry: GeometryStub,
  MeshLambertMaterial: GeometryStub,
  MeshBasicMaterial: GeometryStub,
})

const PRELUDE = `
Math.random = () => 0.25;
var __track = { count: 0, hash: 2166136261 >>> 0 };
var __float = new Float64Array(1);
var __bits = new Uint32Array(__float.buffer);
var __buildingSnapshot = null;
function __record(value) {
  __track.count += 1;
  __float[0] = value;
  var hash = Math.imul(__track.hash ^ __bits[0], 16777619);
  __track.hash = Math.imul(hash ^ __bits[1], 16777619) >>> 0;
}
function __resetTrack() {
  __track.count = 0;
  __track.hash = 2166136261 >>> 0;
  __buildingSnapshot = null;
}
function __onBuildingsDone(colliderCount, occ) {
  __buildingSnapshot = {
    colliderCount: colliderCount,
    occ: Array.from(occ),
    drawCount: __track.count,
    sequenceHash: __track.hash,
  };
}
var __legacyMakeRng = null;
function __makeTrackedRng(seed) {
  var base = __legacyMakeRng(seed);
  var rng = function () {
    var value = base();
    __record(value);
    return value;
  };
  rng.int = function (a, b) { return Math.floor(rng() * (b - a + 1)) + a; };
  rng.pick = function (arr) { return arr[Math.floor(rng() * arr.length)]; };
  rng.chance = function (p) { return rng() < p; };
  rng.range = function (a, b) { return a + rng() * (b - a); };
  rng.shuffle = function (arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var current = copy[i];
      copy[i] = copy[j];
      copy[j] = current;
    }
    return copy;
  };
  return rng;
}
`

/** Builds the vm context holding the extracted legacy world generation. */
export function createLegacyContext(legacySource) {
  let code = SLICES.map(([start, end, includeEnd]) =>
    sliceLegacy(legacySource, start, end, includeEnd),
  ).join('\n')

  const anchor = code.indexOf(BUILDINGS_DONE_ANCHOR)
  if (anchor === -1) {
    throw new Error('Legacy accessory-pass anchor not found in the slice')
  }
  code =
    code.slice(0, anchor) +
    '__onBuildingsDone(WORLD.colliders.length, WORLD.occ);\n' +
    code.slice(anchor)

  const context = vm.createContext({
    THREE: THREE_STUB,
    scene: new Object3DStub(),
    MAT: () => new GeometryStub(),
    EMIT: () => new GeometryStub(),
    BOXG: new GeometryStub(),
    shadeHex: (hex, factor) => {
      const color = new Color(hex)
      color.multiplyScalar(factor)
      return color.getHex()
    },
    applyTheme: () => {},
    makeGroundTexture: () => null,
    prerenderMinimap: () => {},
    console,
  })

  vm.runInContext(PRELUDE, context)
  vm.runInContext(code, context)
  vm.runInContext(
    'var __legacyMakeRng = makeRng; makeRng = __makeTrackedRng;',
    context,
  )
  return context
}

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

function encodeCollider(collider) {
  return COLLIDER_FIELDS.map((field) => collider[field])
}

function encodeOccupancy(occupancy) {
  return Array.from(occupancy).join('')
}

function encodeHash(hash) {
  return hash.toString(16).padStart(8, '0')
}

function propList(colliders, kind) {
  return colliders
    .filter((collider) => collider.kind === kind)
    .map((collider) => ({
      x: (collider.minx + collider.maxx) / 2,
      z: (collider.minz + collider.maxz) / 2,
    }))
}

function readLegacyWorld(context, input) {
  vm.runInContext('__resetTrack()', context)
  vm.runInContext(`genWorld(${JSON.stringify(input)})`, context)

  const state = vm.runInContext(
    '({ world: WORLD, snapshot: __buildingSnapshot, track: __track })',
    context,
  )
  const { world, snapshot, track } = state
  const colliders = Array.from(world.colliders)
  const builtKinds = Array.from(world.builtKinds)
  const structures = Array.from(world.structures)
  const chestSpots = Array.from(world.chestSpots)
  const spawn = { x: world.spawn.x, z: world.spawn.z }

  return {
    input,
    seedStr: world.seedStr,
    seed: world.seed,
    theme: world.theme.id,
    builtKinds,
    structures: structures.map((structure) => ({ ...structure })),
    spawn,
    chestSpots: chestSpots.map((spot) => ({ ...spot })),
    occupancy: encodeOccupancy(world.occ),
    occupancyAfterBuildings: encodeOccupancy(snapshot.occ),
    sections: {
      border: [0, 4],
      buildings: [4, snapshot.colliderCount],
      props: [snapshot.colliderCount, colliders.length],
    },
    colliders: colliders.map(encodeCollider),
    props: {
      barrels: propList(colliders, 'barrel'),
      crates: propList(colliders, 'crate'),
      lamps: Array.from(world.lampPos, (lamp) => ({
        x: lamp.x,
        z: lamp.z,
      })),
    },
    rng: {
      drawCount: track.count,
      sequenceHash: encodeHash(track.hash),
      afterBuildings: {
        drawCount: snapshot.drawCount,
        sequenceHash: encodeHash(snapshot.sequenceHash),
      },
    },
  }
}

/** One collider per line: readable diff, compact file. */
function serializeFixture(fixture) {
  const rows = Object.entries(fixture).map(([key, value]) => {
    if (key !== 'colliders') {
      return `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`
    }
    const lines = value.map((row) => `    ${JSON.stringify(row)}`)
    return `  "colliders": [\n${lines.join(',\n')}\n  ]`
  })
  return `{\n${rows.join(',\n')}\n}\n`
}

export function main() {
  const legacySource = readFileSync(LEGACY_PATH, 'utf8')
  const context = createLegacyContext(legacySource)

  rmSync(OUTPUT_DIR, { recursive: true, force: true })
  mkdirSync(OUTPUT_DIR, { recursive: true })

  for (const { name, input } of FIXTURE_SEEDS) {
    const fixture = readLegacyWorld(context, input)
    writeFileSync(
      join(OUTPUT_DIR, `${name}.json`),
      serializeFixture(fixture),
      'utf8',
    )
    process.stdout.write(
      `${name}: seed ${fixture.seed} (${fixture.seedStr}) theme ${fixture.theme}, ` +
        `${fixture.colliders.length} colliders, ${fixture.rng.drawCount} draws\n`,
    )
  }

  process.stdout.write(
    `${readdirSync(OUTPUT_DIR).length} fixtures written to ${OUTPUT_DIR}\n`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main()
}
