import { ARSENAL } from './arsenal.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface WeaponModel {
  model: string
  assetId: string
}

function weaponModel(model: string): WeaponModel {
  const assetId = `WEAPON_${model.toUpperCase().replaceAll('-', '_')}`
  return { model, assetId }
}

/** Rigged model and preview slug of each weapon of `WEAPONS`. */
export const WEAPON_MODELS: Readonly<Record<string, WeaponModel>> = deepFreeze({
  pistol: weaponModel('pistol'),
  smg: weaponModel('compact-machine-gun'),
  shotgun: weaponModel('shotgun'),
  rifle: weaponModel('assault-rifle'),
  sniper: weaponModel('bolt-action-rifle'),
  railgun: weaponModel('energy-weapon'),
  minigun: weaponModel('minigun'),
  rocket: weaponModel('rocket-launcher'),
  flamer: weaponModel('flamethrower'),
  tesla: weaponModel('energy-weapon'),
  axe: weaponModel('knife'),
  duals: weaponModel('double-pistol'),
  grenade: weaponModel('flashbang'),
  molotov: weaponModel('molotov-cocktail'),
  ...Object.fromEntries(ARSENAL.map(({ id }) => [id, weaponModel(id)])),
})

/** Aim zoom of the guns that declare none; the sniper keeps its own. */
export const AIM_ZOOM = 1.3

/** Assets of the thrown items, small enough to vanish inside the glove. */
export const HAND_ITEM_ASSETS: ReadonlySet<string> = new Set(
  [
    'grenade',
    'molotov',
    'smoke-grenade',
    'sticky-bomb',
    'remote-explosive',
    'shuriken',
  ].map((id) => WEAPON_MODELS[id]!.assetId),
)
