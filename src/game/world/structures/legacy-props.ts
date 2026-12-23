import { STRUCTURE_CATEGORIES } from '../world-constants.ts'
import type { StructureDefinitionInput } from './structure-definition.ts'

/**
 * Legacy prop definitions, transcribed from the seven accessory builders of
 * the former single-file game (`propBarrel` L740, `propCrate` L753,
 * `propContainer` L763, `propRock` L775, `propTree` L783, `propLamp` L798,
 * `propPalisade` L808) and from the accessory block of the legacy `genWorld`
 * (L935-977).
 *
 * Every value is plain data checked against the legacy builder:
 * - `dimensions` is the legacy collider box (w × h × d). The crate definition
 *   is the legacy default cube (`s = 1.4`); placement steps roll its edge
 *   (`size`), the rock rolls a scale (`scale`) applied to its nominal box;
 * - `collision` carries the legacy collider kind (`barrel`, `crate`, `weak`,
 *   `prop`) and the legacy `map` flag (whether the collider is drawn on the
 *   minimap: only the container and the palisade set it);
 * - `destructibility` is the legacy `hp` / `score` pair (`destructible: false`
 *   for the indestructible props);
 * - `explosive` / `explosion` are the legacy barrel blast (`explode(...)`
 *   L2075: radius 4.2, enemy damage 100, player damage 34, structure damage
 *   75) — Task 06 §19 keeps the explosion itself out of scope;
 * - `environmentKind` is the legacy environment category the prop is tracked
 *   under (`barrel`, `crate`, `lamp`), `null` when the legacy tracks none;
 * - `generation.placement.steps` lists the legacy placement blocks that emit
 *   this prop, each with its legacy `order` in the accessory block. The
 *   generator sorts every step of every prop definition by `order`, so the
 *   draw sequence of `genWorld` is reproduced exactly (`prop-placement.js`
 *   validates the step data).
 *
 * None of the legacy props declares a visual asset id: no render asset is
 * registered yet.
 */

function unitEdge(size: number) {
  return { width: size, height: size, depth: size }
}

/** Legacy container colours: `[theme.trim, theme.accent, 0x6a5a4a, 0x42506a]`. */
const CONTAINER_VARIANTS = 4

/**
 * Raw legacy prop definitions. Kept as plain data: `createLegacyStructureRegistry()`
 * registers them right after the six legacy buildings.
 */
export const LEGACY_PROP_DEFINITIONS = Object.freeze([
  {
    id: 'container',
    name: 'Conteneur',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 5.6, height: 2.6, depth: 2.5 }),
    collision: Object.freeze({ solid: true, kind: 'prop', map: true }),
    metadata: Object.freeze({ legacyKind: 'container' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 1,
            pattern: 'free-spot',
            minRadius: 14,
            count: 3,
            alongXChance: 0.5,
            variant: CONTAINER_VARIANTS,
          },
        ],
      },
    },
  },
  {
    id: 'rock',
    name: 'Rocher',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 1.7, height: 1.2, depth: 1.7 }),
    collision: Object.freeze({ solid: true, kind: 'prop', map: false }),
    metadata: Object.freeze({ legacyKind: 'rock' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 2,
            pattern: 'free-spot',
            minRadius: 10,
            rerollCount: true,
            count: { min: 8, max: 12 },
            scale: { min: 0.9, max: 1.6 },
          },
        ],
      },
    },
  },
  {
    id: 'tree',
    name: 'Arbre mort',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 0.9, height: 4.2, depth: 0.9 }),
    collision: Object.freeze({ solid: true, kind: 'prop', map: false }),
    metadata: Object.freeze({ legacyKind: 'tree' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 3,
            pattern: 'free-spot',
            minRadius: 9,
            rerollCount: true,
            count: { min: 8, max: 12 },
          },
        ],
      },
    },
  },
  {
    id: 'palisade',
    name: 'Palissade',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 3.2, height: 2.3, depth: 0.45 }),
    collision: Object.freeze({ solid: true, kind: 'weak', map: true }),
    destructibility: Object.freeze({
      destructible: true,
      maxHp: 70,
      score: 20,
    }),
    metadata: Object.freeze({ legacyKind: 'palisade' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 4,
            pattern: 'rows',
            minRadius: 16,
            rows: 6,
            alongXChance: 0.5,
            count: { min: 2, max: 3 },
            spacing: 3.3,
            margin: 4,
          },
        ],
      },
    },
  },
  {
    id: 'barrel',
    name: 'Baril explosif',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 1, height: 1.4, depth: 1 }),
    collision: Object.freeze({ solid: true, kind: 'barrel', map: false }),
    destructibility: Object.freeze({
      destructible: true,
      maxHp: 26,
      score: 15,
    }),
    explosive: true,
    explosion: Object.freeze({
      radius: 4.2,
      enemyDamage: 100,
      playerDamage: 34,
      structureDamage: 75,
    }),
    environmentKind: 'barrel',
    metadata: Object.freeze({ legacyKind: 'barrel' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 5,
            pattern: 'free-spot',
            minRadius: 10,
            rerollCount: true,
            count: { min: 12, max: 16 },
          },
        ],
      },
    },
  },
  {
    id: 'crate',
    name: 'Caisse',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze(unitEdge(1.4)),
    collision: Object.freeze({ solid: true, kind: 'crate', map: false }),
    destructibility: Object.freeze({
      destructible: true,
      maxHp: 42,
      score: 25,
    }),
    environmentKind: 'crate',
    metadata: Object.freeze({ legacyKind: 'crate' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 6,
            pattern: 'free-spot',
            minRadius: 9,
            rerollCount: true,
            count: { min: 7, max: 10 },
            size: { min: 1.25, max: 1.6 },
            companion: {
              chance: 0.45,
              offsetX: { min: 1.9, max: 2.3 },
              offsetZ: { min: -1.6, max: 1.6 },
              size: { min: 1.1, max: 1.45 },
              margin: 4,
            },
          },
          {
            order: 8,
            pattern: 'attached',
            source: 'prop-stash',
          },
        ],
      },
    },
  },
  {
    id: 'lamp',
    name: 'Lampadaire',
    category: STRUCTURE_CATEGORIES.PROP,
    dimensions: Object.freeze({ width: 0.44, height: 4.8, depth: 0.44 }),
    collision: Object.freeze({ solid: true, kind: 'prop', map: false }),
    environmentKind: 'lamp',
    metadata: Object.freeze({ legacyKind: 'lamp' }),
    generation: {
      weight: 1,
      themes: null,
      placement: {
        steps: [
          {
            order: 7,
            pattern: 'road-line',
            line: { from: -26, to: 26, step: 9 },
            placements: [
              { x: { road: 3.6 }, z: -4.6 },
              { x: { road: -3.6 }, z: 4.6 },
              { x: -4.6, z: { road: 0 } },
              { x: 4.6, z: { road: 3.6 } },
            ],
          },
          {
            order: 9,
            pattern: 'ring',
            count: 4,
            radius: 7.5,
            startAngle: Math.PI / 4,
            angleStep: Math.PI / 2,
          },
        ],
      },
    },
  },
] satisfies StructureDefinitionInput[])
