import { ARSENAL, type ArsenalEntry } from './arsenal.ts'
import { KINGDOM_ARMS } from './kingdom-arms.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** One row of the legacy weapon table. */
export interface WeaponDefinition {
  /** Stable identifier. */
  id: string
  /** Display name (French). */
  name: string
  /** Display category (French). */
  type: string
  /** Damage per projectile or pellet. */
  dmg: number
  /** Cooldown between shots, in seconds. */
  cd: number
  /** Whether the trigger can be held. */
  auto: boolean
  /** Magazine size (`Infinity` for the melee weapon). */
  mag: number
  /** Reserve ammunition capacity (`Infinity` for melee). */
  ammoMax: number
  /** Reload duration, in seconds. */
  reload: number
  /** Spread cone, in radians. */
  spread: number
  /** Projectile count per shot (0 for melee). */
  pellets: number
  /** Sound family key. */
  sfx: string
  /** CSS colour used by the weapon model builder. */
  color: string
  /** Recoil impulse per shot. */
  recoil: number
  /** Weapon tier (0-4), used for auto-equip and loot weights. */
  tier?: number
  /** Extra targets pierced by a hitscan shot. */
  pierce?: number
  /** Aim zoom factor. */
  zoom?: number
  /** Movement speed multiplier while equipped. */
  moveMul?: number
  /** Rocket projectile configuration. */
  rocket?: { speed: number; radius: number; dmg: number }
  /** Flamethrower reach. */
  flamer?: { range: number }
  /** Tesla cone reach and chain count. */
  tesla?: { range: number; chain: number }
  /** Blast of a weapon thrown by hand, charged by holding the trigger. */
  thrown?: { radius: number }
  /** Rounds found at once, for what is picked up rather than reloaded. */
  pack?: number
  /** Melee reach, arc and knockback. */
  melee?: { range: number; arc: number; knock: number }
}

/**
 * Weapon definitions, in the legacy order. Properties are present only on the
 * weapons that declare them in the legacy table (for example `pierce` on the
 * sniper and railgun, `zoom` on the sniper alone).
 */
const BASE_WEAPONS: readonly WeaponDefinition[] = [
  {
    id: 'pistol',
    name: 'PIOCHE-9',
    type: 'PISTOLET',
    dmg: 26,
    cd: 0.26,
    auto: false,
    mag: 12,
    ammoMax: 96,
    reload: 0.95,
    spread: 0.007,
    pellets: 1,
    sfx: 'pistol',
    color: '#ffd447',
    recoil: 0.05,
    tier: 0,
  },
  {
    id: 'smg',
    name: 'GUÊPE',
    type: 'MITRAILLETTE',
    dmg: 13,
    cd: 0.068,
    auto: true,
    mag: 32,
    ammoMax: 288,
    reload: 1.1,
    spread: 0.04,
    pellets: 1,
    sfx: 'smg',
    color: '#ffe066',
    recoil: 0.028,
    tier: 1,
  },
  {
    id: 'shotgun',
    name: 'ÉCLATEUR',
    type: 'FUSIL À POMPE',
    dmg: 14,
    cd: 0.68,
    auto: false,
    mag: 6,
    ammoMax: 48,
    reload: 1.45,
    spread: 0.112,
    pellets: 9,
    sfx: 'shotgun',
    color: '#ff8a5a',
    recoil: 0.14,
    tier: 1,
  },
  {
    id: 'rifle',
    name: 'PULSE-R',
    type: "FUSIL D'ASSAUT",
    dmg: 27,
    cd: 0.112,
    auto: true,
    mag: 30,
    ammoMax: 240,
    reload: 1.2,
    spread: 0.015,
    pellets: 1,
    sfx: 'pistol',
    color: '#8fe4ff',
    recoil: 0.048,
    tier: 2,
  },
  {
    id: 'sniper',
    name: 'LONGUE-VUE',
    type: 'FUSIL DE PRÉCISION',
    dmg: 210,
    cd: 0.95,
    auto: false,
    mag: 5,
    ammoMax: 30,
    reload: 1.8,
    spread: 0.0008,
    pellets: 1,
    pierce: 2,
    sfx: 'sniper',
    color: '#b48cff',
    recoil: 0.2,
    zoom: 2.6,
    tier: 3,
  },
  {
    id: 'railgun',
    name: 'RAILGUN',
    type: 'CANON À RAIL',
    dmg: 170,
    cd: 0.85,
    auto: false,
    mag: 4,
    ammoMax: 24,
    reload: 1.9,
    spread: 0.0008,
    pellets: 1,
    pierce: 4,
    sfx: 'rail',
    color: '#7df9ff',
    recoil: 0.16,
    tier: 3,
  },
  {
    id: 'minigun',
    name: 'MOISSONNEUSE',
    type: 'MITRAILLEUSE LOURDE',
    dmg: 9,
    cd: 0.042,
    auto: true,
    mag: 120,
    ammoMax: 480,
    reload: 2.7,
    spread: 0.058,
    pellets: 1,
    sfx: 'minigun',
    color: '#ffb347',
    recoil: 0.026,
    moveMul: 0.72,
    tier: 3,
  },
  {
    id: 'rocket',
    name: 'DÉTONATEUR',
    type: 'LANCE-ROQUETTES',
    dmg: 70,
    cd: 0.95,
    auto: false,
    mag: 2,
    ammoMax: 12,
    reload: 2.1,
    spread: 0.006,
    pellets: 1,
    sfx: 'rocket',
    color: '#ff5a3c',
    recoil: 0.2,
    rocket: { speed: 34, radius: 5.5, dmg: 150 },
    tier: 4,
  },
  {
    id: 'flamer',
    name: 'BRASERO',
    type: 'LANCE-FLAMMES',
    dmg: 7,
    cd: 0.045,
    auto: true,
    mag: 70,
    ammoMax: 280,
    reload: 1.6,
    spread: 0.05,
    pellets: 1,
    sfx: 'flamer',
    color: '#ff9d3c',
    recoil: 0.01,
    flamer: { range: 9.5 },
    moveMul: 0.92,
    tier: 3,
  },
  {
    id: 'tesla',
    name: 'ARC-MAÎTRE',
    type: 'CANON TESLA',
    dmg: 42,
    cd: 0.25,
    auto: true,
    mag: 20,
    ammoMax: 90,
    reload: 1.6,
    spread: 0.01,
    pellets: 1,
    sfx: 'tesla',
    color: '#9df5ff',
    recoil: 0.04,
    tesla: { range: 11, chain: 4 },
    tier: 4,
  },
  {
    id: 'axe',
    name: 'COUTEAU',
    type: 'MÊLÉE',
    dmg: 95,
    cd: 0.5,
    auto: true,
    mag: Infinity,
    ammoMax: Infinity,
    reload: 0.1,
    spread: 0,
    pellets: 0,
    sfx: 'melee',
    color: '#e6e0d0',
    recoil: 0.1,
    melee: { range: 3.0, arc: 1.3, knock: 9 },
    tier: 2,
  },
  {
    id: 'duals',
    name: 'JUMELLES',
    type: 'DOUBLE PISTOLETS',
    dmg: 19,
    cd: 0.105,
    auto: true,
    mag: 24,
    ammoMax: 168,
    reload: 1.3,
    spread: 0.022,
    pellets: 1,
    sfx: 'pistol',
    color: '#ff7ad9',
    recoil: 0.03,
    tier: 2,
  },
  {
    id: 'grenade',
    name: 'PIGNE-44',
    type: 'ARME DE JET',
    dmg: 140,
    cd: 0.9,
    auto: false,
    mag: 1,
    ammoMax: 6,
    reload: 0.7,
    spread: 0,
    pellets: 1,
    sfx: 'melee',
    color: '#7a8a4a',
    recoil: 0,
    tier: 2,
    thrown: { radius: 5 },
  },
  {
    id: 'molotov',
    name: 'BRAISE',
    type: 'ARME DE JET',
    dmg: 60,
    cd: 0.9,
    auto: false,
    mag: 1,
    ammoMax: 6,
    reload: 0.7,
    spread: 0,
    pellets: 1,
    sfx: 'melee',
    color: '#ff7a2a',
    recoil: 0,
    tier: 2,
    thrown: { radius: 4 },
  },
]

/** A catalogue weapon: the numbers of its base, changed by its own. */
function fromArsenal({
  base,
  binds: _binds,
  effects: _effects,
  projectile: _projectile,
  ...own
}: ArsenalEntry): WeaponDefinition {
  const row = BASE_WEAPONS.find(({ id }) => id === base)!
  return { ...row, ...own }
}

/** A weapon of the kingdom is shown under the name of its model. */
function inKingdomColours(row: WeaponDefinition): WeaponDefinition {
  const arm = KINGDOM_ARMS[row.id]
  if (!arm) return row
  const { name, type = row.type, zoom } = arm
  return { ...row, name, type, ...(zoom ? { zoom } : {}) }
}

export const WEAPONS: readonly WeaponDefinition[] = deepFreeze(
  [...BASE_WEAPONS, ...ARSENAL.map(fromArsenal)].map(inKingdomColours),
)
