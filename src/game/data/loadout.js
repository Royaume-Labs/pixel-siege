import { deepFreeze } from '../../shared/utils/deep-freeze.js'

/**
 * Weapons carried at the start of a run: two guns, then the melee weapon.
 * Temporary until pickups exist; `model` is the slug of the weapon asset.
 */
export const START_LOADOUT = deepFreeze([
  { id: 'rifle', model: 'assault-rifle', assetId: 'WEAPON_ASSAULT_RIFLE' },
  { id: 'shotgun', model: 'shotgun', assetId: 'WEAPON_SHOTGUN' },
  { id: 'axe', model: 'knife', assetId: 'WEAPON_KNIFE' },
])

/** Aim zoom of the guns that declare none; the sniper keeps its own. */
export const AIM_ZOOM = 1.3
