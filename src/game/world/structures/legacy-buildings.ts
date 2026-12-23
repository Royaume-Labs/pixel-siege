import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { LEGACY_PROP_DEFINITIONS } from './legacy-props.ts'
import type { StructureDefinitionInput } from './structure-definition.ts'
import { StructureRegistry } from './structure-registry.ts'

/**
 * Legacy building definitions, transcribed from the six builders of
 * the former single-file game (`buildHouse`, `buildWarehouse`, `buildLab`,
 * `buildBunker`, `buildRuin`, `buildTower`) and from the `kinds` pool of the
 * legacy `genWorld` (`['house','house','house','warehouse','warehouse','lab',
 * 'bunker','ruin','ruin','tower']`, hence the `weight` values below).
 *
 * Every value is plain data checked against the legacy builder:
 * - `generation.placement.tiles` is the tile footprint rolled by the legacy
 *   loop (`rng.int(min, max)` per axis; the tower is fixed at 3 × 3);
 * - `generation.placement.height` is the legacy wall height roll (`H`);
 * - `generation.placement.inset` is the legacy `wT * T - 1.2` body inset;
 * - `wallThickness` is the legacy wall thickness (`th`);
 * - `structural.roof` is the legacy solid roof (`kind: 'roof'`, `map: false`):
 *   one slab with `expand` over the body and `thickness` in world units, or
 *   the warehouse `bands` (skylight strips) with the same expand and
 *   thickness; the ruin has no roof;
 * - `generation.placement.chestSpots` is the legacy chest spot roll (`inside:
 *   true`, `inset` from the body edge);
 * - `dimensions` / `footprint` are the nominal size of the middle of the
 *   legacy roll range, used when a definition is instantiated outside the
 *   generator.
 *
 * None of the legacy buildings is destructible or explosive: their wall and
 * roof colliders are plain solid boxes (`hp: 0`, `destructible: false`).
 */

const LEGACY_BODY_INSET = 1.2

function bodyDimensions(
  widthTiles: number,
  depthTiles: number,
  height: number,
) {
  return {
    width: widthTiles * 2.5 - LEGACY_BODY_INSET,
    height,
    depth: depthTiles * 2.5 - LEGACY_BODY_INSET,
  }
}

function tileFootprint(widthTiles: number, depthTiles: number) {
  return { width: widthTiles * 2.5, depth: depthTiles * 2.5 }
}

function roof(expand: number, thickness: number, { beforeDecor = false } = {}) {
  return {
    expand: { width: expand, depth: expand },
    thickness,
    beforeDecor,
  }
}

/**
 * Raw legacy building definitions, in legacy pool order. Kept as plain data:
 * `createLegacyStructureRegistry()` registers them in a fresh registry.
 */
export const LEGACY_BUILDING_DEFINITIONS = Object.freeze([
  {
    id: 'house',
    name: 'Maison',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(6, 6, 3.8),
    footprint: tileFootprint(6, 6),
    modules: [
      { kind: 'parapet', height: 0.45, thickness: 0.3, offset: 0.15 },
      {
        kind: 'chimney',
        chance: 0.6,
        width: 1,
        height: 1.6,
        depth: 1,
        spread: 0.25,
      },
    ],
    wallThickness: 0.55,
    // Legacy `buildHouse` emits the roof slab before the parapets and chimney.
    structural: { roof: roof(0.6, 0.35, { beforeDecor: true }) },
    metadata: { legacyKind: 'house' },
    generation: {
      weight: 3,
      themes: null,
      placement: {
        tiles: { width: { min: 5, max: 7 }, depth: { min: 5, max: 7 } },
        height: { min: 3.3, max: 4.3 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 2, inset: 2.2 },
        openings: {
          doors: 1,
          doorWidth: 2.3,
          doorHeight: 2.45,
          windows: { min: 3, max: 5 },
        },
      },
    },
  },
  {
    id: 'warehouse',
    name: 'Entrepôt',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(9, 8, 5),
    footprint: tileFootprint(9, 8),
    modules: [
      { kind: 'pillar', size: 0.7, offset: 0.24 },
      {
        // Legacy decorative crates stashed along the warehouse sides
        // (`WORLD.pendingCrates`, instantiated later by the accessory block).
        kind: 'prop-stash',
        prop: 'crate',
        count: 2,
        inset: 2.2,
        edgeInset: 2.0,
        sideChance: 0.5,
        size: 1.4,
      },
    ],
    wallThickness: 0.55,
    structural: {
      // Legacy skylight bands: three strips instead of one roof slab. Legacy
      // `buildWarehouse` emits the roof after its pillars, so `beforeDecor`
      // stays false.
      roof: {
        expand: { width: 0.6 },
        thickness: 0.3,
        bands: { strip: 1.9, middle: 1.2, overhang: 0.25 },
        beforeDecor: false,
      },
    },
    metadata: { legacyKind: 'warehouse' },
    generation: {
      weight: 2,
      themes: null,
      placement: {
        tiles: { width: { min: 8, max: 10 }, depth: { min: 7, max: 9 } },
        height: { min: 5, max: 5 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 2, max: 3, inset: 2.4 },
        openings: {
          doors: 2,
          doorWidth: 4,
          doorHeight: 3.8,
          windows: 2,
          sill: 2.6,
          head: 3.6,
        },
      },
    },
  },
  {
    id: 'lab',
    name: 'Laboratoire',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(8, 7, 3.75),
    footprint: tileFootprint(8, 7),
    modules: [
      {
        kind: 'partition',
        thickness: 0.35,
        doorWidth: 2,
        doorHeight: 2.3,
        door: { min: 1.5, margin: 1.5 },
      },
      {
        // Second partition standing along Z in the north half, rolled only
        // when the body is deeper than 12 units (legacy `if(d>12)`).
        kind: 'cross-partition',
        minDepth: 12,
        chance: 0.5,
        offset: 0.18,
        thicknessRatio: 0.7,
        shrink: 2.5,
        door: { start: 0.8, end: 2.5, height: 2.3 },
      },
    ],
    wallThickness: 0.5,
    structural: { roof: roof(0.6, 0.32) },
    metadata: { legacyKind: 'lab' },
    generation: {
      weight: 1,
      themes: null,
      placement: {
        tiles: { width: { min: 7, max: 9 }, depth: { min: 6, max: 8 } },
        height: { min: 3.5, max: 4 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 2, max: 2, inset: 2.2, centerGap: 2.4 },
        openings: {
          doors: 2,
          doorWidth: 2.1,
          doorHeight: 2.4,
          windows: { min: 2, max: 4 },
        },
      },
    },
  },
  {
    id: 'bunker',
    name: 'Bunker',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(6, 5, 2.7),
    footprint: tileFootprint(6, 5),
    modules: [{ kind: 'roof-plot', size: 1.1, height: 0.7, inset: 0.8 }],
    wallThickness: 1,
    // Legacy `buildBunker` emits the roof slab before the roof plots.
    structural: { roof: roof(0.8, 0.6, { beforeDecor: true }) },
    metadata: { legacyKind: 'bunker' },
    generation: {
      weight: 1,
      themes: null,
      placement: {
        tiles: { width: { min: 5, max: 7 }, depth: { min: 5, max: 6 } },
        height: { min: 2.7, max: 2.7 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 1, inset: 2.4 },
        openings: {
          doors: 1,
          doorWidth: 2.2,
          doorHeight: 2.2,
          windows: 2,
          sill: 1.2,
          head: 1.75,
        },
      },
    },
  },
  {
    id: 'ruin',
    name: 'Ruine',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(7, 6, 3.1),
    footprint: tileFootprint(7, 6),
    modules: [
      {
        kind: 'rubble',
        count: { min: 3, max: 5 },
        lengthMin: 0.9,
        lengthMax: 1.7,
        heightMin: 0.5,
        heightMax: 1.3,
        depthMin: 0.9,
        depthMax: 1.7,
        inset: 1.5,
      },
      {
        kind: 'column',
        chance: 0.7,
        spread: 0.25,
        size: 0.8,
        extraHeight: 0.9,
      },
    ],
    wallThickness: 0.55,
    structural: {},
    metadata: { legacyKind: 'ruin' },
    generation: {
      weight: 2,
      themes: null,
      placement: {
        tiles: { width: { min: 6, max: 8 }, depth: { min: 5, max: 7 } },
        height: { min: 2.6, max: 3.6 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 1, inset: 2.2 },
        openings: {
          gaps: {
            chance: 0.52,
            start: { min: 0.3, max: 1.6 },
            length: { min: 1.6, max: 3.4 },
            spacing: { min: 0.5, max: 1.4 },
            edge: 0.2,
            stop: 1.2,
          },
        },
      },
    },
  },
  {
    id: 'tower',
    name: 'Tour',
    category: STRUCTURE_CATEGORIES.BUILDING,
    dimensions: bodyDimensions(3, 3, 7.35),
    footprint: tileFootprint(3, 3),
    // Legacy tower plots sit outside the body (`w / 2 + 0.25`): negative inset.
    modules: [{ kind: 'roof-plot', size: 0.5, height: 0.8, inset: -0.25 }],
    wallThickness: 0.65,
    // Legacy `buildTower` emits the roof slab before the roof plots.
    structural: { roof: roof(0.9, 0.4, { beforeDecor: true }) },
    metadata: { legacyKind: 'tower' },
    generation: {
      weight: 1,
      themes: null,
      placement: {
        tiles: { width: { min: 3, max: 3 }, depth: { min: 3, max: 3 } },
        height: { min: 6.5, max: 8.2 },
        inset: LEGACY_BODY_INSET,
        clearance: 1,
        margin: 2,
        chestSpots: { min: 1, max: 1, inset: 2 },
        openings: {
          doors: 1,
          doorWidth: 2.2,
          doorHeight: 2.4,
          windows: 3,
          sill: 3.4,
          head: 4.4,
        },
      },
    },
  },
] satisfies StructureDefinitionInput[])

/**
 * Create a fresh registry holding the six legacy building definitions followed
 * by the seven legacy prop definitions, in legacy pool then accessory order.
 * Every call returns an independent `StructureRegistry`; the definitions are
 * frozen copies, so callers never share a registry or a mutable definition.
 */
export function createLegacyStructureRegistry(): StructureRegistry {
  const registry = new StructureRegistry()
  for (const definition of LEGACY_BUILDING_DEFINITIONS) {
    registry.register(definition)
  }
  for (const definition of LEGACY_PROP_DEFINITIONS) {
    registry.register(definition)
  }
  return registry
}
