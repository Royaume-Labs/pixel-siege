#!/usr/bin/env node
/**
 * Dev script (never shipped): regenerates the legacy world parity fixtures.
 *
 * It reads `legacy/pixel-siege-3d.html` without modifying it, extracts the real
 * world-generation code (`hashSeed`, `makeRng`, `shadeHex`, `THEMES`,
 * `themeFor`, `worldBox`, `clearWorld`, `buildWallSide`, `buildingFloor`,
 * `sideOpenings`, the six `build*` builders, the seven `prop*` builders,
 * `genWorld` and `tileRoad`) and runs `genWorld(seedInput)` in a `node:vm`
 * context with a minimal THREE / DOM stub. The stub only fakes meshes,
 * materials, groups and the visual-only helpers (`applyTheme`,
 * `makeGroundTexture`, `prerenderMinimap`): it never changes arithmetic and
 * never touches the seeded draw stream.
 *
 * Two controlled patches are injected in the extracted sources:
 * - the body of `makeRng`'s generator reports every drawn float to a recorder
 *   (draw count and sequence hash, the draw-order check of §21);
 * - `genWorld` calls a hook right after the building loop (`const free=[];`)
 *   so the fixtures snapshot the world as it is once the buildings exist, the
 *   only part of generation migrated so far (props belong to #9, border
 *   colliders to #14).
 * `Math.random` is replaced inside the vm only (it only feeds colours and
 * prop visuals) so fixtures are reproducible.
 *
 * Usage: `npm run fixtures:legacy-world`
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import { THEMES } from '../src/game/data/themes.js'
import {
  compactOccupancy,
  createDrawRecorder,
  snapshotColliders,
} from '../src/game/world/legacy-parity.test-helper.js'

const LEGACY_URL = new URL('../legacy/pixel-siege-3d.html', import.meta.url)
const FIXTURES_DIR = new URL(
  '../src/game/world/__fixtures__/legacy-worlds/',
  import.meta.url,
)

/** Fixed seed set of the parity fixtures (one entry per committed file). */
export const FIXTURE_CASES = Object.freeze([
  { id: 'royaume', input: 'ROYAUME' },
  // Empty input: legacy normalization falls back to the default seed.
  { id: 'default-empty', input: '' },
  // Lowercase and longer than 16 characters: `royaume-extra-long-seed`
  // normalizes to `ROYAUME-EXTRA-LO`.
  { id: 'lowercase-long', input: 'royaume-extra-long-seed' },
  // One seed per non-default theme, picked with `themeFor(seed)`.
  { id: 'theme-neon', input: 'ALPHA' },
  { id: 'theme-boreal', input: 'DELTA' },
  { id: 'theme-toxic', input: 'BRAVO' },
  // Extra plain seeds to widen the snapshot coverage.
  { id: 'extra-papa', input: 'PAPA' },
  { id: 'extra-sierra', input: 'SIERRA' },
])

function readLegacySource() {
  return readFileSync(fileURLToPath(LEGACY_URL), 'utf8')
}

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker)
  if (start === -1) throw new Error(`Legacy marker not found: ${startMarker}`)
  const end = source.indexOf(endMarker, start)
  if (end === -1) throw new Error(`Legacy marker not found: ${endMarker}`)
  return source.slice(start, end + endMarker.length)
}

/** Extract a function declaration, matching braces outside strings/comments. */
function extractFunction(source, signature) {
  const start = source.indexOf(signature)
  if (start === -1) throw new Error(`Legacy function not found: ${signature}`)
  let depth = 0
  let quote = null
  for (let index = start; index < source.length; index += 1) {
    const char = source[index]
    if (quote) {
      if (char === '\\') index += 1
      else if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') quote = char
    else if (char === '{') depth += 1
    else if (char === '}') {
      depth -= 1
      if (depth === 0) return source.slice(start, index + 1)
    }
  }
  throw new Error(`Unterminated legacy function: ${signature}`)
}

function replaceOnce(source, marker, replacement) {
  const parts = source.split(marker)
  if (parts.length !== 2) {
    throw new Error(`Legacy marker expected once: ${marker}`)
  }
  return parts[0] + replacement + parts[1]
}

/** Build the vm script from the legacy source, with the recorder patches. */
function buildLegacyScript() {
  const source = readLegacySource()

  let makeRng = extractFunction(source, 'function makeRng(seed){')
  makeRng = replaceOnce(
    makeRng,
    'return ((t^(t>>>14))>>>0)/4294967296;};',
    'const __draw=((t^(t>>>14))>>>0)/4294967296;__recordDraw(__draw);return __draw;};',
  )

  let world = extractBetween(
    source,
    'const T=2.5, MAP=64, HALF=MAP*T/2;',
    'function tileRoad(i){ return (i+0.5-MAP/2)*T; }',
  )
  world = replaceOnce(
    world,
    'const free=[];',
    [
      'if(typeof __onAfterBuildings==="function"){',
      '  __onAfterBuildings({',
      '    colliders: WORLD.colliders.slice(),',
      '    chestSpots: WORLD.chestSpots.slice(),',
      '    builtKinds: builtKinds.slice(),',
      '    structures: WORLD.structures.map(function(s){ return {kind:s.kind,cx:s.cx,cz:s.cz,w:s.w,d:s.d}; }),',
      '    occupancy: WORLD.occ,',
      '  });',
      '}',
      'const free=[];',
    ].join('\n  '),
  )

  return [
    "'use strict';",
    'const BOXG=new THREE.BoxGeometry(1,1,1);',
    'const MATCACHE={};',
    extractFunction(source, 'function MAT(hex,opts){'),
    extractFunction(source, 'function EMIT(hex){'),
    extractBetween(
      source,
      'const TAU=Math.PI*2;',
      'const $=id=>document.getElementById(id);',
    ),
    extractBetween(source, 'function hashSeed(str){', 'return h>>>0;}'),
    makeRng,
    extractFunction(source, 'function shadeHex(hex,f){'),
    extractBetween(
      source,
      'const THEMES=[',
      'function themeFor(seed){ return THEMES[seed%THEMES.length]; }',
    ),
    'let fogMul=1;',
    world,
    ';globalThis.__genWorld = genWorld;',
  ].join('\n')
}

const LEGACY_SCRIPT = buildLegacyScript()

/** Minimal THREE stub: meshes, geometries, materials and groups only. */
const THREE_STUB = {
  BoxGeometry: class {},
  PlaneGeometry: class {},
  CylinderGeometry: class {},
  DodecahedronGeometry: class {},
  MeshLambertMaterial: class {},
  MeshBasicMaterial: class {},
  Group: class {
    constructor() {
      this.position = { set() {} }
      this.rotation = { x: 0, y: 0, z: 0 }
      this.userData = {}
    }
    add() {}
    remove() {}
  },
  Mesh: class {
    constructor() {
      this.position = { set() {} }
      this.scale = { set() {} }
      this.rotation = { x: 0, y: 0, z: 0 }
      this.userData = {}
    }
  },
  Color: class {
    constructor(hex) {
      this.hex = hex
    }
    multiplyScalar() {
      return this
    }
    getHex() {
      return this.hex
    }
  },
}

/**
 * Run the real legacy `genWorld(seedInput)` in an isolated vm context.
 *
 * @param {string} seedInput Raw seed submitted to the legacy generator.
 * @returns {{ afterBuildings: object, afterProps: object }}
 */
export function runLegacyWorld(seedInput) {
  const recorder = createDrawRecorder()
  let snapshot = null

  const sandbox = {
    THREE: THREE_STUB,
    scene: { add() {}, remove() {} },
    window: {},
    document: { getElementById: () => ({}) },
    applyTheme() {},
    makeGroundTexture() {
      return null
    },
    prerenderMinimap() {},
    __recordDraw(value) {
      recorder.record(value)
    },
    __onAfterBuildings(state) {
      snapshot = {
        colliders: snapshotColliders(state.colliders),
        chestSpots: state.chestSpots.map((spot) => ({ ...spot })),
        builtKinds: [...state.builtKinds],
        structures: state.structures.map((structure) => ({ ...structure })),
        occupancy: compactOccupancy(state.occupancy),
        rng: recorder.snapshot(),
      }
    },
  }

  const context = vm.createContext(sandbox)
  // Visual-only calls (`shadeHex` variance, wood colours, prop jitter); the
  // seeded stream never goes through `Math.random`.
  vm.runInContext('Math.random = () => 0.5', context)
  vm.runInContext(LEGACY_SCRIPT, context, {
    filename: 'legacy-pixel-siege-world.mjs',
  })
  const returned = vm.runInContext(
    `JSON.stringify(__genWorld(${JSON.stringify(seedInput)}))`,
    context,
    { filename: 'legacy-gen-world.mjs' },
  )

  if (snapshot === null) {
    throw new Error('Legacy genWorld never reached the after-buildings hook')
  }

  const world = vm.runInContext('WORLD', context)
  const result = JSON.parse(returned)
  return {
    result: { seed: result.seed, seedStr: result.seedStr, theme: result.theme.id },
    afterBuildings: snapshot,
    afterProps: {
      spawn: { ...world.spawn },
      props: {
        barrels: snapshotColliders(world.barrelList),
        crates: snapshotColliders(world.crateList),
        lamps: world.lampPos.map((lamp) => ({ x: lamp.x, z: lamp.z })),
      },
      rng: recorder.snapshot(),
    },
  }
}

function writeFixtures() {
  const fixtures = []
  for (const fixtureCase of FIXTURE_CASES) {
    const { afterBuildings, afterProps, result } = runLegacyWorld(
      fixtureCase.input,
    )
    fixtures.push({
      id: fixtureCase.id,
      input: fixtureCase.input,
      seedStr: result.seedStr,
      seed: result.seed,
      theme: result.theme,
      colliders: afterBuildings.colliders,
      chestSpots: afterBuildings.chestSpots,
      occupancy: afterBuildings.occupancy,
      builtKinds: afterBuildings.builtKinds,
      structures: afterBuildings.structures,
      spawn: afterProps.spawn,
      rng: afterBuildings.rng,
      rngAfterProps: afterProps.rng,
      props: afterProps.props,
    })
  }
  return fixtures
}

function main() {
  const fixtures = writeFixtures()
  const themeIds = new Set(THEMES.map((theme) => theme.id))
  const coveredThemes = new Set(fixtures.map((fixture) => fixture.theme))
  for (const themeId of themeIds) {
    if (!coveredThemes.has(themeId)) {
      throw new Error(`No legacy fixture covers the theme "${themeId}"`)
    }
  }
  const dir = fileURLToPath(FIXTURES_DIR)
  mkdirSync(dir, { recursive: true })
  for (const fixture of fixtures) {
    const file = `${dir}/${fixture.id}.json`
    writeFileSync(file, `${JSON.stringify(fixture, null, 2)}\n`, 'utf8')
    console.log(
      `${fixture.id}: seed ${fixture.seedStr} (${fixture.theme}), ` +
        `${fixture.colliders.length} colliders, ` +
        `${fixture.rng.draws} draws @ after-buildings`,
    )
  }
  console.log(`Wrote ${fixtures.length} legacy world fixtures to ${dir}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main()
}
