import { describe, expect, it } from 'vitest'

import { THEMES } from '../data/themes.ts'
import { StructureRegistry } from './structures/structure-registry.ts'
import { STRUCTURE_CATEGORIES } from './world-constants.ts'
import { WORLD_GENERATOR_VERSION, WorldGenerator } from './world-generator.ts'

/**
 * Golden test of the generation algorithm: it locks the bump of
 * `WORLD_GENERATOR_VERSION`.
 *
 * The registry below is deliberately NOT the legacy registry and is never
 * touched by definition work: only a change to the algorithm itself (draw
 * order, placement loop, occupancy rules, id derivation, content rules baked
 * in the algorithm) may move the fingerprint. A definition change moves its
 * own `version` and is refused by the save pool, not by this test.
 *
 * When the algorithm changes on purpose: bump `WORLD_GENERATOR_VERSION` in
 * `world-generator.js`, then record the new fingerprint under the new version
 * (see `src/game/world/AGENTS.md`). Bumping without recording breaks the
 * "records a snapshot for the current version" test; recording without
 * bumping breaks this one.
 */

const GOLDEN_DEFINITIONS = Object.freeze([
  {
    id: 'golden-house',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 8, height: 3.2, depth: 8 },
    footprint: { width: 10, depth: 10 },
    wallThickness: 0.5,
    modules: [
      { kind: 'parapet', height: 0.4, thickness: 0.25, offset: 0.1 },
      {
        kind: 'chimney',
        chance: 0.6,
        width: 1,
        height: 1.5,
        depth: 1,
        spread: 0.2,
      },
    ],
    structural: {
      roof: { expand: { width: 0.5, depth: 0.5 }, thickness: 0.3 },
    },
    generation: {
      weight: 3,
      themes: null,
      placement: {
        tiles: { width: { min: 4, max: 5 }, depth: { min: 4, max: 5 } },
        height: { min: 2.8, max: 3.6 },
        inset: 0.6,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 2, inset: 1.5 },
        openings: {
          doors: 1,
          doorWidth: 2,
          doorHeight: 2.2,
          windows: { min: 1, max: 3 },
        },
      },
    },
  },
  {
    id: 'golden-silo',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 6.5, height: 5, depth: 6.5 },
    footprint: { width: 7.5, depth: 7.5 },
    wallThickness: 0.6,
    modules: [{ kind: 'roof-plot', size: 0.6, height: 0.5, inset: 0.3 }],
    structural: {
      roof: { expand: { width: 0.4, depth: 0.4 }, thickness: 0.4 },
    },
    generation: {
      weight: 2,
      themes: null,
      placement: {
        tiles: { width: { min: 3, max: 3 }, depth: { min: 3, max: 3 } },
        height: { min: 5, max: 5 },
        inset: 0.4,
        clearance: 1,
        margin: 2,
        minRadius: 6,
        chestSpots: { min: 0, max: 0, inset: 1 },
        openings: {
          doors: 1,
          doorWidth: 1.8,
          doorHeight: 2.1,
          windows: 1,
          sill: 2.2,
          head: 3.2,
        },
      },
    },
  },
  {
    id: 'golden-den',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: { width: 11, height: 2.8, depth: 6.5 },
    footprint: { width: 12.5, depth: 7.5 },
    wallThickness: 0.45,
    modules: [
      {
        kind: 'rubble',
        count: { min: 2, max: 3 },
        lengthMin: 0.6,
        lengthMax: 1.2,
        heightMin: 0.4,
        heightMax: 0.9,
        depthMin: 0.6,
        depthMax: 1.2,
        inset: 1,
      },
    ],
    structural: {},
    generation: {
      weight: 1,
      themes: null,
      placement: {
        tiles: { width: { min: 5, max: 6 }, depth: { min: 3, max: 4 } },
        height: { min: 2.4, max: 3.2 },
        inset: 0.5,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 1, inset: 1.2 },
        openings: {
          gaps: {
            chance: 0.5,
            start: { min: 0.3, max: 1.4 },
            length: { min: 1.4, max: 2.6 },
            spacing: { min: 0.6, max: 1.2 },
            edge: 0.2,
            stop: 1,
          },
        },
      },
    },
  },
])

function createGoldenRegistry() {
  const registry = new StructureRegistry()
  for (const definition of GOLDEN_DEFINITIONS) registry.register(definition)
  return registry
}

const DEFAULT_SETTINGS = Object.freeze({
  buildingCount: 9,
  buildingCountSpread: 3,
})

/**
 * Fixed inputs of the golden test: one forced-theme seed per theme of
 * `data/themes.js`, plus two seeds in non-default generator settings (the
 * building target is part of what the algorithm draws, so it is locked too).
 */
const GOLDEN_CASES = Object.freeze([
  ...THEMES.map((theme) =>
    Object.freeze({
      name: `theme:${theme.id}`,
      seed: 'GOLDEN',
      theme: theme.id,
      settings: DEFAULT_SETTINGS,
    }),
  ),
  Object.freeze({
    name: 'settings:count=4,spread=0',
    seed: 'GOLDEN',
    theme: null,
    settings: Object.freeze({ buildingCount: 4, buildingCountSpread: 0 }),
  }),
  Object.freeze({
    name: 'settings:count=6,spread=4,theme=neon',
    seed: 'SIEGE',
    theme: 'neon',
    settings: Object.freeze({ buildingCount: 6, buildingCountSpread: 4 }),
  }),
])

/**
 * Golden fingerprint: one line per generated structure, in generation order,
 * with its id, its definition and its final position and dimensions. Any
 * change to the draw order, the placement loop, the occupancy rules or the id
 * derivation moves at least one line.
 */
function fingerprint(caseInput: Readonly<{ name: `theme:${any}`; seed: "GOLDEN"; theme: any; settings: Readonly<{ buildingCount: 9; buildingCountSpread: 3 }> }> | Readonly<{ name: "settings:count=4,spread=0"; seed: "GOLDEN"; theme: null; settings: Readonly<{ buildingCount: 4; buildingCountSpread: 0 }> }> | Readonly<{ name: "settings:count=6,spread=4,theme=neon"; seed: "SIEGE"; theme: "neon"; settings: Readonly<{ buildingCount: 6; buildingCountSpread: 4 }> }> | { settings: { buildingCount: number; buildingCountSpread: number }; name: `theme:${any}`; seed: "GOLDEN"; theme: any } | { settings: { buildingCount: number; buildingCountSpread: number }; name: "settings:count=4,spread=0"; seed: "GOLDEN"; theme: null } | { settings: { buildingCount: number; buildingCountSpread: number }; name: "settings:count=6,spread=4,theme=neon"; seed: "SIEGE"; theme: "neon" } | { seed: string; name: `theme:${any}`; theme: any; settings: Readonly<{ buildingCount: 9; buildingCountSpread: 3 }> } | { seed: string; name: "settings:count=4,spread=0"; theme: null; settings: Readonly<{ buildingCount: 4; buildingCountSpread: 0 }> } | { seed: string; name: "settings:count=6,spread=4,theme=neon"; theme: "neon"; settings: Readonly<{ buildingCount: 6; buildingCountSpread: 4 }> }, registry = createGoldenRegistry()) {
  const generator = new WorldGenerator({ registry, ...caseInput.settings })
  const options = caseInput.theme === null ? {} : { theme: caseInput.theme }
  const generation = generator.generate(caseInput.seed, options)
  return Object.freeze({
    themeId: generation.theme.id,
    structures: Object.freeze(
      generation.structures.map(
        (structure: { id: any; definitionId: any; position: { x: any; y: any; z: any }; dimensions: { width: any; height: any; depth: any } }) =>
          `${structure.id}|${structure.definitionId}|${structure.position.x},${structure.position.y},${structure.position.z}|${structure.dimensions.width},${structure.dimensions.height},${structure.dimensions.depth}`,
      ),
    ),
  })
}

/**
 * Recorded fingerprints, keyed by `WORLD_GENERATOR_VERSION`. Only add an entry
 * when the version is bumped: the snapshot of an older version is kept as the
 * record of what that version produced.
 */
const GOLDEN_SNAPSHOT_V1 = Object.freeze({
  'theme:ruins': Object.freeze({
    themeId: 'ruins',
    structures: Object.freeze([
      'golden-silo-a079f804-ruins-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-ruins-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-ruins-44-46|golden-house|36.25,0,40|11.9,2.9948820505291223,9.4',
      'golden-house-a079f804-ruins-22-57|golden-house|-20,0,68.75|9.4,3.4226498199626803,11.9',
      'golden-silo-a079f804-ruins-23-19|golden-silo|-18.75,0,-28.75|7.1,5,7.1',
      'golden-house-a079f804-ruins-11-45|golden-house|-46.25,0,38.75|11.9,3.0269937343895434,11.9',
      'golden-silo-a079f804-ruins-17-13|golden-silo|-33.75,0,-43.75|7.1,5,7.1',
      'golden-silo-a079f804-ruins-25-42|golden-silo|-13.75,0,28.75|7.1,5,7.1',
      'golden-den-a079f804-ruins-40-19|golden-den|27.5,0,-28.75|14.5,2.562334836088121,7',
      'golden-silo-a079f804-ruins-22-49|golden-silo|-21.25,0,46.25|7.1,5,7.1',
      'golden-house-a079f804-ruins-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
    ]),
  }),
  'theme:desert': Object.freeze({
    themeId: 'desert',
    structures: Object.freeze([
      'golden-silo-a079f804-desert-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-desert-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-desert-44-46|golden-house|36.25,0,40|11.9,2.9948820505291223,9.4',
      'golden-house-a079f804-desert-22-57|golden-house|-20,0,68.75|9.4,3.4226498199626803,11.9',
      'golden-silo-a079f804-desert-23-19|golden-silo|-18.75,0,-28.75|7.1,5,7.1',
      'golden-house-a079f804-desert-11-45|golden-house|-46.25,0,38.75|11.9,3.0269937343895434,11.9',
      'golden-silo-a079f804-desert-17-13|golden-silo|-33.75,0,-43.75|7.1,5,7.1',
      'golden-silo-a079f804-desert-25-42|golden-silo|-13.75,0,28.75|7.1,5,7.1',
      'golden-den-a079f804-desert-40-19|golden-den|27.5,0,-28.75|14.5,2.562334836088121,7',
      'golden-silo-a079f804-desert-22-49|golden-silo|-21.25,0,46.25|7.1,5,7.1',
      'golden-house-a079f804-desert-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
    ]),
  }),
  'theme:neon': Object.freeze({
    themeId: 'neon',
    structures: Object.freeze([
      'golden-silo-a079f804-neon-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-neon-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-neon-44-46|golden-house|36.25,0,40|11.9,2.9948820505291223,9.4',
      'golden-house-a079f804-neon-22-57|golden-house|-20,0,68.75|9.4,3.4226498199626803,11.9',
      'golden-silo-a079f804-neon-23-19|golden-silo|-18.75,0,-28.75|7.1,5,7.1',
      'golden-house-a079f804-neon-11-45|golden-house|-46.25,0,38.75|11.9,3.0269937343895434,11.9',
      'golden-silo-a079f804-neon-17-13|golden-silo|-33.75,0,-43.75|7.1,5,7.1',
      'golden-silo-a079f804-neon-25-42|golden-silo|-13.75,0,28.75|7.1,5,7.1',
      'golden-den-a079f804-neon-40-19|golden-den|27.5,0,-28.75|14.5,2.562334836088121,7',
      'golden-silo-a079f804-neon-22-49|golden-silo|-21.25,0,46.25|7.1,5,7.1',
      'golden-house-a079f804-neon-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
    ]),
  }),
  'theme:boreal': Object.freeze({
    themeId: 'boreal',
    structures: Object.freeze([
      'golden-silo-a079f804-boreal-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-boreal-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-boreal-44-46|golden-house|36.25,0,40|11.9,2.9948820505291223,9.4',
      'golden-house-a079f804-boreal-22-57|golden-house|-20,0,68.75|9.4,3.4226498199626803,11.9',
      'golden-silo-a079f804-boreal-23-19|golden-silo|-18.75,0,-28.75|7.1,5,7.1',
      'golden-house-a079f804-boreal-11-45|golden-house|-46.25,0,38.75|11.9,3.0269937343895434,11.9',
      'golden-silo-a079f804-boreal-17-13|golden-silo|-33.75,0,-43.75|7.1,5,7.1',
      'golden-silo-a079f804-boreal-25-42|golden-silo|-13.75,0,28.75|7.1,5,7.1',
      'golden-den-a079f804-boreal-40-19|golden-den|27.5,0,-28.75|14.5,2.562334836088121,7',
      'golden-silo-a079f804-boreal-22-49|golden-silo|-21.25,0,46.25|7.1,5,7.1',
      'golden-house-a079f804-boreal-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
    ]),
  }),
  'theme:toxic': Object.freeze({
    themeId: 'toxic',
    structures: Object.freeze([
      'golden-silo-a079f804-toxic-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-toxic-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-toxic-44-46|golden-house|36.25,0,40|11.9,2.9948820505291223,9.4',
      'golden-house-a079f804-toxic-22-57|golden-house|-20,0,68.75|9.4,3.4226498199626803,11.9',
      'golden-silo-a079f804-toxic-23-19|golden-silo|-18.75,0,-28.75|7.1,5,7.1',
      'golden-house-a079f804-toxic-11-45|golden-house|-46.25,0,38.75|11.9,3.0269937343895434,11.9',
      'golden-silo-a079f804-toxic-17-13|golden-silo|-33.75,0,-43.75|7.1,5,7.1',
      'golden-silo-a079f804-toxic-25-42|golden-silo|-13.75,0,28.75|7.1,5,7.1',
      'golden-den-a079f804-toxic-40-19|golden-den|27.5,0,-28.75|14.5,2.562334836088121,7',
      'golden-silo-a079f804-toxic-22-49|golden-silo|-21.25,0,46.25|7.1,5,7.1',
      'golden-house-a079f804-toxic-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
    ]),
  }),
  'settings:count=4,spread=0': Object.freeze({
    themeId: 'boreal',
    structures: Object.freeze([
      'golden-house-a079f804-boreal-37-57|golden-house|17.5,0,67.5|9.4,2.8783948918804523,9.4',
      'golden-house-a079f804-boreal-17-46|golden-house|-31.25,0,41.25|11.9,3.1063330681994556,11.9',
      'golden-silo-a079f804-boreal-41-48|golden-silo|26.25,0,43.75|7.1,5,7.1',
      'golden-silo-a079f804-boreal-59-25|golden-silo|71.25,0,-13.75|7.1,5,7.1',
    ]),
  }),
  'settings:count=6,spread=4,theme=neon': Object.freeze({
    themeId: 'neon',
    structures: Object.freeze([
      'golden-den-955f3b0c-neon-10-40|golden-den|-47.5,0,23.75|14.5,3.15411787070334,7',
      'golden-house-955f3b0c-neon-2-39|golden-house|-68.75,0,23.75|11.9,3.268990359455347,11.9',
      'golden-silo-955f3b0c-neon-43-38|golden-silo|31.25,0,18.75|7.1,5,7.1',
      'golden-house-955f3b0c-neon-12-5|golden-house|-45,0,-61.25|9.4,3.5870003951713443,11.9',
      'golden-house-955f3b0c-neon-9-14|golden-house|-52.5,0,-40|9.4,3.05587314106524,9.4',
      'golden-house-955f3b0c-neon-53-39|golden-house|58.75,0,23.75|11.9,3.2443557888269425,11.9',
      'golden-den-955f3b0c-neon-45-6|golden-den|38.75,0,-61.25|12,2.7567429916933177,7',
    ]),
  }),
})

const GOLDEN_SNAPSHOT_V4 = Object.freeze({
  'theme:ruins': Object.freeze({
    themeId: 'ruins',
    structures: Object.freeze([
      'golden-silo-a079f804-ruins-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-ruins-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-ruins-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-ruins-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-ruins-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
      'golden-den-a079f804-ruins-22-23|golden-den|-17.5,0,-18.75|14.5,2.6606194067746403,7',
      'golden-house-a079f804-ruins-9-55|golden-house|-51.25,0,62.5|11.9,3.386117785423994,9.4',
      'golden-silo-a079f804-ruins-58-45|golden-silo|68.75,0,36.25|7.1,5,7.1',
      'golden-house-a079f804-ruins-2-38|golden-house|-70,0,20|9.4,3.254190204665065,9.4',
      'golden-house-a079f804-ruins-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
      'golden-house-a079f804-ruins-45-15|golden-house|38.75,0,-37.5|11.9,3.177082229591906,9.4',
    ]),
  }),
  'theme:desert': Object.freeze({
    themeId: 'desert',
    structures: Object.freeze([
      'golden-silo-a079f804-desert-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-desert-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-desert-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-desert-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-desert-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
      'golden-den-a079f804-desert-22-23|golden-den|-17.5,0,-18.75|14.5,2.6606194067746403,7',
      'golden-house-a079f804-desert-9-55|golden-house|-51.25,0,62.5|11.9,3.386117785423994,9.4',
      'golden-silo-a079f804-desert-58-45|golden-silo|68.75,0,36.25|7.1,5,7.1',
      'golden-house-a079f804-desert-2-38|golden-house|-70,0,20|9.4,3.254190204665065,9.4',
      'golden-house-a079f804-desert-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
      'golden-house-a079f804-desert-45-15|golden-house|38.75,0,-37.5|11.9,3.177082229591906,9.4',
    ]),
  }),
  'theme:neon': Object.freeze({
    themeId: 'neon',
    structures: Object.freeze([
      'golden-silo-a079f804-neon-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-neon-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-neon-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-neon-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-neon-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
      'golden-den-a079f804-neon-22-23|golden-den|-17.5,0,-18.75|14.5,2.6606194067746403,7',
      'golden-house-a079f804-neon-9-55|golden-house|-51.25,0,62.5|11.9,3.386117785423994,9.4',
      'golden-silo-a079f804-neon-58-45|golden-silo|68.75,0,36.25|7.1,5,7.1',
      'golden-house-a079f804-neon-2-38|golden-house|-70,0,20|9.4,3.254190204665065,9.4',
      'golden-house-a079f804-neon-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
      'golden-house-a079f804-neon-45-15|golden-house|38.75,0,-37.5|11.9,3.177082229591906,9.4',
    ]),
  }),
  'theme:boreal': Object.freeze({
    themeId: 'boreal',
    structures: Object.freeze([
      'golden-silo-a079f804-boreal-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-boreal-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-boreal-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-boreal-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-boreal-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
      'golden-den-a079f804-boreal-22-23|golden-den|-17.5,0,-18.75|14.5,2.6606194067746403,7',
      'golden-house-a079f804-boreal-9-55|golden-house|-51.25,0,62.5|11.9,3.386117785423994,9.4',
      'golden-silo-a079f804-boreal-58-45|golden-silo|68.75,0,36.25|7.1,5,7.1',
      'golden-house-a079f804-boreal-2-38|golden-house|-70,0,20|9.4,3.254190204665065,9.4',
      'golden-house-a079f804-boreal-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
      'golden-house-a079f804-boreal-45-15|golden-house|38.75,0,-37.5|11.9,3.177082229591906,9.4',
    ]),
  }),
  'theme:toxic': Object.freeze({
    themeId: 'toxic',
    structures: Object.freeze([
      'golden-silo-a079f804-toxic-12-17|golden-silo|-46.25,0,-33.75|7.1,5,7.1',
      'golden-house-a079f804-toxic-51-49|golden-house|53.75,0,47.5|11.9,3.1503194700926542,9.4',
      'golden-house-a079f804-toxic-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-toxic-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-toxic-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
      'golden-den-a079f804-toxic-22-23|golden-den|-17.5,0,-18.75|14.5,2.6606194067746403,7',
      'golden-house-a079f804-toxic-9-55|golden-house|-51.25,0,62.5|11.9,3.386117785423994,9.4',
      'golden-silo-a079f804-toxic-58-45|golden-silo|68.75,0,36.25|7.1,5,7.1',
      'golden-house-a079f804-toxic-2-38|golden-house|-70,0,20|9.4,3.254190204665065,9.4',
      'golden-house-a079f804-toxic-38-12|golden-house|20,0,-45|9.4,3.063210857100785,9.4',
      'golden-house-a079f804-toxic-45-15|golden-house|38.75,0,-37.5|11.9,3.177082229591906,9.4',
    ]),
  }),
  'settings:count=4,spread=0': Object.freeze({
    themeId: 'boreal',
    structures: Object.freeze([
      'golden-house-a079f804-boreal-37-57|golden-house|17.5,0,67.5|9.4,2.8783948918804523,9.4',
      'golden-house-a079f804-boreal-54-14|golden-house|61.25,0,-40|11.9,3.355443584360182,9.4',
      'golden-house-a079f804-boreal-39-46|golden-house|22.5,0,41.25|9.4,3.082885468751192,11.9',
      'golden-house-a079f804-boreal-18-57|golden-house|-28.75,0,67.5|11.9,3.25308619402349,9.4',
    ]),
  }),
  'settings:count=6,spread=4,theme=neon': Object.freeze({
    themeId: 'neon',
    structures: Object.freeze([
      'golden-den-955f3b0c-neon-10-40|golden-den|-47.5,0,23.75|14.5,3.15411787070334,7',
      'golden-house-955f3b0c-neon-13-44|golden-house|-41.25,0,36.25|11.9,3.329022045619786,11.9',
      'golden-house-955f3b0c-neon-12-5|golden-house|-45,0,-61.25|9.4,3.5870003951713443,11.9',
      'golden-house-955f3b0c-neon-47-8|golden-house|42.5,0,-55|9.4,2.804796323738992,9.4',
      'golden-house-955f3b0c-neon-53-39|golden-house|58.75,0,23.75|11.9,3.2443557888269425,11.9',
      'golden-house-955f3b0c-neon-5-46|golden-house|-61.25,0,40|11.9,2.8681045204401014,9.4',
      'golden-silo-955f3b0c-neon-49-16|golden-silo|46.25,0,-36.25|7.1,5,7.1',
    ]),
  }),
})

const GOLDEN_SNAPSHOTS = Object.freeze({
  [1]: GOLDEN_SNAPSHOT_V1,
  // Version 2 only adds what the generator used to drop: the decor colliders
  // (parapets, chimney, pillars, partitions, roof plots, rubble, column), the
  // lab cross partition and the warehouse roof bands. No structure is placed,
  // sized or named differently, so the fingerprint is the version 1 one.
  [2]: GOLDEN_SNAPSHOT_V1,
  // Version 3 adds the four world-owned border colliders ahead of the building
  // colliders. The fingerprint covers structures only, and no structure is
  // placed, sized or named differently, so the fingerprint is still the
  // version 1 one.
  [3]: GOLDEN_SNAPSHOT_V1,
  // Version 4 fixes the draw order so the building stream matches the legacy
  // `genWorld` draw for draw (chest spot count re-rolled on every iteration of
  // the legacy loop condition, ruin gap sides rolled N,S,W,E, rubble count
  // re-rolled per iteration, lab chest spots alternating around the centre
  // gap, warehouse crate spots) and appends the legacy accessory props placed
  // by `PropPlacer` after the building loop. Placement now follows the legacy
  // draws, so several structures move to the tiles the legacy game placed them
  // on. The golden registry holds buildings only, so the prop placer has no
  // step to run and consumes no random draw here.
  [4]: GOLDEN_SNAPSHOT_V4,
})

describe('world generator golden snapshot', () => {
  it('records a snapshot for the current generator version', () => {
    expect(
      GOLDEN_SNAPSHOTS,
      `WORLD_GENERATOR_VERSION is ${WORLD_GENERATOR_VERSION} but no golden snapshot was recorded for it; record GOLDEN_SNAPSHOTS[${WORLD_GENERATOR_VERSION}]`,
    ).toHaveProperty(String(WORLD_GENERATOR_VERSION))
  })

  it('covers every theme and a non-default generator configuration', () => {
    const forcedThemes = GOLDEN_CASES.filter(
      (entry) => entry.theme !== null,
    ).map((entry) => entry.theme)
    expect(new Set(forcedThemes)).toEqual(
      new Set(THEMES.map((theme) => theme.id)),
    )
    expect(
      GOLDEN_CASES.some(
        (entry) =>
          entry.settings.buildingCount !== DEFAULT_SETTINGS.buildingCount ||
          entry.settings.buildingCountSpread !==
            DEFAULT_SETTINGS.buildingCountSpread,
      ),
    ).toBe(true)
  })

  it.each(GOLDEN_CASES.map((entry) => [entry.name, entry]))(
    'matches the snapshot for %s',
    (name, entry) => {
      const expected = GOLDEN_SNAPSHOTS[WORLD_GENERATOR_VERSION]?.[name]
      expect(expected, `No golden snapshot for "${name}"`).toBeDefined()
      expect(fingerprint(entry)).toEqual(expected)
    },
  )

  it('fails as soon as the generated structures change', () => {
    const entry = GOLDEN_CASES[0]
    const expected = GOLDEN_SNAPSHOTS[WORLD_GENERATOR_VERSION]?.[entry.name]
    expect(expected).toBeDefined()

    const otherSettings = fingerprint({
      ...entry,
      settings: { buildingCount: 3, buildingCountSpread: 0 },
    })
    const otherSeed = fingerprint({ ...entry, seed: 'AUTRE' })

    expect(otherSettings.structures.length).toBeGreaterThan(0)
    expect(otherSettings).not.toEqual(expected)
    expect(otherSeed.structures.length).toBeGreaterThan(0)
    expect(otherSeed).not.toEqual(expected)
  })
})
