import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} RarityDefinition
 * @property {string} id Stable identifier.
 * @property {string} name Display name (French).
 * @property {number} mul Damage multiplier.
 * @property {number} col Hex colour (0xRRGGBB).
 * @property {string} css CSS colour.
 */

/**
 * Rarity definitions, in the legacy order (ascending quality). The legacy
 * runtime writes an `idx` property onto these objects; that index is runtime
 * state and is deliberately absent here.
 *
 * @type {readonly RarityDefinition[]}
 */
export const RARITIES: readonly RarityDefinition[] = deepFreeze([
  { id: 'common', name: 'COMMUN', mul: 1.0, col: 0xcfc7e6, css: '#cfc7e6' },
  {
    id: 'uncommon',
    name: 'PEU COMMUN',
    mul: 1.12,
    col: 0x5bf08a,
    css: '#5bf08a',
  },
  { id: 'rare', name: 'RARE', mul: 1.26, col: 0x5aa9ff, css: '#5aa9ff' },
  { id: 'epic', name: 'ÉPIQUE', mul: 1.42, col: 0xc07dff, css: '#c07dff' },
  {
    id: 'legendary',
    name: 'LÉGENDAIRE',
    mul: 1.65,
    col: 0xffb347,
    css: '#ffb347',
  },
])
