import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} HairDyeDefinition
 * @property {string} id Stable identifier, safe to save or send.
 * @property {string} label Display name (French).
 * @property {string} color Mid tone of the dye, for swatches and texture painting.
 */

/**
 * Hair colours the player can choose, for every body. `brown` is the bitmap
 * embedded in the models; `tools/character/build-character-base.mjs` paints one
 * `hair-<id>.png` per other dye and per body.
 *
 * @type {Readonly<Record<string, HairDyeDefinition>>}
 */
export const HAIR_DYES: Readonly<Record<string, HairDyeDefinition>> = deepFreeze({
  brown: { id: 'brown', label: 'Châtain', color: '#392b21' },
  black: { id: 'black', label: 'Noir', color: '#1c1a1c' },
  blond: { id: 'blond', label: 'Blond', color: '#c29b58' },
  red: { id: 'red', label: 'Roux', color: '#8f4222' },
  grey: { id: 'grey', label: 'Gris', color: '#8d8d92' },
  white: { id: 'white', label: 'Blanc', color: '#cfccc4' },
  green: { id: 'green', label: 'Vert', color: '#3a7446' },
})

export const DEFAULT_HAIR_DYE = HAIR_DYES.brown.id
