import { ARSENAL, type ArsenalEntry } from "@/game/data/arsenal"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** The knife of the arrival: a start, not a weapon to stay with, and never one to work on or to sell. */
export const KNIFE_ID = "axe"

/** What the player throws by hand: no weapon to unlock, bought at the station and never found in a run. */
export const GRENADE_ID = "grenade"

/** One row of the weapon table. */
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
  rocket?: {
    speed: number
    radius: number
    dmg: number
  }
  /** Tesla cone reach and chain count. */
  tesla?: {
    range: number
    chain: number
  }
  /** Blast of a weapon thrown by hand, charged by holding the trigger. */
  thrown?: { radius: number }
  /** Melee reach, arc and knockback. */
  melee?: {
    range: number
    arc: number
    knock: number
  }
}

/** The base weapons. A property a weapon does not declare does not apply to it. */
const BASE_WEAPONS: readonly WeaponDefinition[] = [
  {
    id: "pistol",
    name: "PIOCHE-9",
    type: "PISTOLET",
    dmg: 26,
    cd: 0.26,
    auto: false,
    mag: 12,
    ammoMax: 96,
    reload: 0.95,
    spread: 0.007,
    pellets: 1,
    sfx: "pistol",
    color: "#ffd447",
    recoil: 0.05,
    tier: 0,
  },
  {
    id: "smg",
    name: "GUÊPE",
    type: "MITRAILLETTE",
    dmg: 13,
    cd: 0.068,
    auto: true,
    mag: 32,
    ammoMax: 288,
    reload: 1.1,
    spread: 0.04,
    pellets: 1,
    sfx: "smg",
    color: "#ffe066",
    recoil: 0.028,
    tier: 1,
  },
  {
    id: "shotgun",
    name: "ÉCLATEUR",
    type: "FUSIL À POMPE",
    dmg: 14,
    cd: 0.68,
    auto: false,
    mag: 6,
    ammoMax: 48,
    reload: 1.45,
    spread: 0.112,
    pellets: 9,
    sfx: "shotgun",
    color: "#ff8a5a",
    recoil: 0.14,
    tier: 1,
  },
  {
    id: "rifle",
    name: "PULSE-R",
    type: "FUSIL D'ASSAUT",
    dmg: 27,
    cd: 0.112,
    auto: true,
    mag: 30,
    ammoMax: 240,
    reload: 1.2,
    spread: 0.015,
    pellets: 1,
    sfx: "pistol",
    color: "#8fe4ff",
    recoil: 0.048,
    tier: 2,
  },
  {
    id: "sniper",
    name: "LONGUE-VUE",
    type: "FUSIL DE PRÉCISION",
    dmg: 210,
    cd: 0.95,
    auto: false,
    mag: 5,
    ammoMax: 30,
    reload: 1.8,
    spread: 0.0008,
    pellets: 1,
    pierce: 2,
    sfx: "sniper",
    color: "#b48cff",
    recoil: 0.2,
    zoom: 2.6,
    tier: 3,
  },
  {
    id: "railgun",
    name: "RAILGUN",
    type: "CANON À RAIL",
    dmg: 170,
    cd: 0.85,
    auto: false,
    mag: 4,
    ammoMax: 24,
    reload: 1.9,
    spread: 0.0008,
    pellets: 1,
    pierce: 4,
    sfx: "rail",
    color: "#7df9ff",
    recoil: 0.16,
    tier: 3,
  },
  {
    id: "rocket",
    name: "DÉTONATEUR",
    type: "LANCE-ROQUETTES",
    dmg: 70,
    cd: 0.95,
    auto: false,
    mag: 2,
    ammoMax: 12,
    reload: 2.1,
    spread: 0.006,
    pellets: 1,
    sfx: "rocket",
    color: "#ff5a3c",
    recoil: 0.2,
    rocket: { speed: 34, radius: 5.5, dmg: 150 },
    tier: 4,
  },
  {
    id: "tesla",
    name: "ARC-MAÎTRE",
    type: "CANON TESLA",
    dmg: 42,
    cd: 0.25,
    auto: true,
    mag: 20,
    ammoMax: 90,
    reload: 1.6,
    spread: 0.01,
    pellets: 1,
    sfx: "tesla",
    color: "#9df5ff",
    recoil: 0.04,
    tesla: { range: 11, chain: 4 },
    tier: 4,
  },
  {
    id: KNIFE_ID,
    name: "COUTEAU",
    type: "MÊLÉE",
    dmg: 35,
    cd: 0.65,
    auto: true,
    mag: Infinity,
    ammoMax: Infinity,
    reload: 0.1,
    spread: 0,
    pellets: 0,
    sfx: "melee",
    color: "#e6e0d0",
    recoil: 0.1,
    melee: { range: 2.6, arc: 1.3, knock: 5 },
    tier: 2,
  },
  {
    id: GRENADE_ID,
    name: "PIGNE-44",
    type: "ARME DE JET",
    dmg: 140,
    cd: 0.9,
    auto: false,
    mag: 1,
    ammoMax: 6,
    reload: 0.7,
    spread: 0,
    pellets: 1,
    sfx: "melee",
    color: "#7a8a4a",
    recoil: 0,
    tier: 2,
    thrown: { radius: 5 },
  },
]

/** Base of the machine guns, not a weapon by itself. */
const MACHINE_GUN: WeaponDefinition = {
  id: "minigun",
  name: "MOISSONNEUSE",
  type: "MITRAILLEUSE LOURDE",
  dmg: 9,
  cd: 0.042,
  auto: true,
  mag: 120,
  ammoMax: 480,
  reload: 2.7,
  spread: 0.058,
  pellets: 1,
  sfx: "minigun",
  color: "#ffb347",
  recoil: 0.026,
  moveMul: 0.72,
  tier: 3,
}

/** A catalogue weapon: the numbers of its base, changed by its own. */
const fromArsenal = ({ base, ...own }: ArsenalEntry): WeaponDefinition => {
  const row = BASE_WEAPONS.find(({ id }) => id === base) ?? MACHINE_GUN
  return { ...row, ...own }
}

/** A weapon of the kingdom is shown under the name of its model. */
const inKingdomColours = (row: WeaponDefinition): WeaponDefinition => {
  const arm = KINGDOM_ARMS[row.id]

  if (!arm) return row

  const { name, type = row.type, zoom } = arm
  return { ...row, name, type, ...(zoom ? { zoom } : {}) }
}

export const WEAPONS: readonly WeaponDefinition[] = deepFreeze([...BASE_WEAPONS, ...ARSENAL.map(fromArsenal)].map(inKingdomColours))

const BY_ID: ReadonlyMap<string, WeaponDefinition> = new Map(WEAPONS.map((row) => [row.id, row]))

/** The row of a weapon of the table; `undefined` for one it does not hold. */
export const weaponOf = (id: string): WeaponDefinition | undefined => BY_ID.get(id)

/** What a weapon is called on the screens: its name, or its id when the game has none. */
export const weaponName = (id: string): string => weaponOf(id)?.name ?? id
