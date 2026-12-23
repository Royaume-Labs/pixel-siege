import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} CharacterBodyDefinition
 * @property {string} id Stable identifier, safe to save or send.
 * @property {string} label Display name (French).
 */

/**
 * Bodies the player can choose from. Every body shares the character rig, its
 * regions and its clips; the model of each one is mapped in
 * `render/asset-registry.js`.
 *
 * @type {Readonly<Record<'male'|'female', CharacterBodyDefinition>>}
 */
export const CHARACTER_BODIES: Readonly<Record<'male' | 'female', CharacterBodyDefinition>> = deepFreeze({
  male: { id: 'male', label: 'Homme' },
  female: { id: 'female', label: 'Femme' },
})

export const DEFAULT_CHARACTER_BODY = CHARACTER_BODIES.male.id
