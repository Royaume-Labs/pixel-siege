/*
 * The arms and weapons of the kingdom (#300): which model each weapon of the
 * game takes in `public/assets/models/arms/`, made by
 * `tools/weapons/import-arms.ts`. A weapon with no entry here is retired: it
 * keeps its numbers but never shows up in a run.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type ScopeKind = 'sniper' | 'svd' | 'crossbow'

/** A look laid over the base texture of a weapon, same unwrapping. */
export interface WeaponSkin {
  id: string
  /** Display name (French). */
  name: string
  /** Image under `public/`. */
  texture: string
}

export interface KingdomArm {
  /** Name of the model and of its clips. */
  model: string
  /** Display name (French). */
  name: string
  type?: string
  zoom?: number
  /** Scope image laid over the screen down the sights. */
  scope?: ScopeKind
  /** Loaded one shell at a time. */
  shells?: boolean
  melee?: boolean
  /** None yet; the game works with an empty list. */
  skins: readonly WeaponSkin[]
}

type Traits = Omit<KingdomArm, 'model' | 'name' | 'skins'>

const arm = (model: string, name: string, traits: Traits = {}): KingdomArm => ({
  model,
  name,
  ...traits,
  skins: [],
})

/** By weapon id of `data/weapons.ts`. */
export const KINGDOM_ARMS: Readonly<Record<string, KingdomArm>> = deepFreeze({
  rifle: arm('m4a1', 'M4A1'),
  'heavy-assault-rifle': arm('ak47', 'AK-47'),
  'tactical-carbine': arm('scarh', 'SCAR-H'),
  'burst-rifle': arm('famas', 'FAMAS'),
  smg: arm('mp5', 'MP5'),
  'suppressed-machine-gun': arm('ump45', 'UMP-45'),
  'high-capacity-machine-gun': arm('p90', 'P90'),
  vector: arm('vector', 'VECTOR'),
  shotgun: arm('remington870', 'REMINGTON 870', { shells: true }),
  'semi-automatic-shotgun': arm('spas12', 'SPAS-12', { shells: true }),
  mossberg500: arm('mossberg500', 'MOSSBERG 500', { shells: true }),
  'automatic-shotgun': arm('saiga12', 'SAIGA-12'),
  sniper: arm('awp', 'AWP', { scope: 'sniper' }),
  'anti-materiel-rifle': arm('m82', 'M82', { scope: 'sniper' }),
  'semi-automatic-sniper-rifle': arm('svd', 'SVD', { scope: 'svd' }),
  'heavy-sniper-rifle': arm('m95', 'M95', { scope: 'sniper' }),
  m249: arm('m249', 'M249'),
  'belt-fed-machine-gun': arm('pkm', 'PKM'),
  'heavy-machine-gun': arm('rpk', 'RPK'),
  'high-rate-machine-gun': arm('mg3', 'MG3'),
  pistol: arm('glock17', 'GLOCK 17'),
  'magnum-revolver': arm('deagle', 'DESERT EAGLE'),
  'semi-automatic-pistol': arm('usps', 'USP-S'),
  'compact-pistol': arm('p226', 'P226'),
  rocket: arm('rpg7', 'RPG-7'),
  'explosive-grenade-launcher': arm('m320', 'M320'),
  railgun: arm('arbalete', 'ARBALÈTE', {
    type: 'ARBALÈTE',
    zoom: 2.2,
    scope: 'crossbow',
  }),
  tesla: arm('impulsion', 'CANON À IMPULSION'),
  axe: arm('couteau', 'COUTEAU', { melee: true }),
  machette: arm('machette', 'MACHETTE', { melee: true }),
  katana: arm('katana', 'KATANA', { melee: true }),
  hache: arm('hache', 'HACHE', { melee: true }),
})

/** Whether a run can give this weapon. */
export const isInPlay = (id: string): boolean => Object.hasOwn(KINGDOM_ARMS, id)
