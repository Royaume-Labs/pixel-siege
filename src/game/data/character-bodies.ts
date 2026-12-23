import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type CharacterBodyId = 'male' | 'female'

export interface CharacterBodyDefinition {
  /** Stable identifier, safe to save or send. */
  id: CharacterBodyId
  /** Display name (French). */
  label: string
}

/**
 * Bodies the player can choose from. Every body shares the character rig, its
 * regions and its clips; the model of each one is mapped in
 * `render/asset-registry.ts`.
 */
export const CHARACTER_BODIES: Readonly<
  Record<CharacterBodyId, CharacterBodyDefinition>
> = deepFreeze({
  male: { id: 'male', label: 'Homme' },
  female: { id: 'female', label: 'Femme' },
})

export const DEFAULT_CHARACTER_BODY = CHARACTER_BODIES.male.id
