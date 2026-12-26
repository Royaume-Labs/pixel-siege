import {
  CHEST_RARITY_BOUNDS,
  CHEST_TABLE,
  ENEMY_DROPS,
  LOOT,
  PLACE_FAVOUR,
  PLACE_LOOT,
  PLACE_WEAPONS,
  type ChestRewardType,
  type PickupKind,
} from '../../data/loot.ts'
import { LOOT_TABLES } from '../../data/loot-sites.ts'
import { WEAPONS } from '../../data/weapons.ts'
import { isInPlay } from '../../data/kingdom-arms.ts'
import type { ChestStyle } from '../../data/loot-models.ts'

/** Pure reward resolution; every draw comes from the caller's stream. */
export type Draw = () => number

export interface ChestContent {
  type: ChestRewardType | (string & {})
  weaponId?: string
  rarity?: number
}

export function rollRarity(draw: Draw, loot: number) {
  const roll = draw() / Math.max(0.5, loot)
  return CHEST_RARITY_BOUNDS.filter((bound) => roll < bound).length
}

/** Best weapon tier a chest may hold at a wave. */
export const tierCap = (wave: number) =>
  LOOT.tierByWave.findLast((step) => wave >= step.wave)?.tier ??
  LOOT.tierByWave[0].tier

/**
 * Weighted by tier and wave. In the chest of a place, the weapons above the
 * tier of the wave are left out and those of the place weigh more.
 */
export function pickWeaponId(draw: Draw, wave: number, style?: ChestStyle) {
  const favoured = style && PLACE_WEAPONS[style]
  const cap = style ? tierCap(wave) : Infinity
  const pool = Object.values(WEAPONS)
    .filter(({ id }) => isInPlay(id))
    .filter((row) => (row.tier ?? 0) <= cap && !(style && row.id === 'axe'))
    .map(({ id, type, tier = 0 }) => {
      if (id === LOOT.starterWeapon.id) return LOOT.starterWeapon
      const weight =
        (LOOT.tierWeights[tier] ?? 0.5) *
        (tier <= 1 ? 1.2 : 1) *
        (1 + wave * (tier >= 3 ? 0.1 : 0.02))
      return {
        id,
        weight: favoured?.includes(type) ? weight * PLACE_FAVOUR : weight,
      }
    })
  let roll = draw() * pool.reduce((sum, { weight }) => sum + weight, 0)
  for (const { id, weight } of pool) {
    roll -= weight
    if (roll <= 0) return id
  }
  return 'smg'
}

function rollPlace(roll: number, style: ChestStyle): ChestRewardType {
  const entries = Object.entries(PLACE_LOOT[style]) as [
    ChestRewardType,
    number,
  ][]
  let left = roll * entries.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [type, weight] of entries) {
    left -= weight
    if (left < 0) return type
  }
  return entries[entries.length - 1][0]
}

/** A loot table narrows the chest table and keeps its relative weights. */
function rollType(roll: number, table?: string): ChestRewardType {
  if (!table) return CHEST_TABLE.find(({ below }) => roll < below)!.type
  const types = LOOT_TABLES[table]
  if (!types) throw new RangeError(`Unknown loot table: "${table}"`)
  const entries = CHEST_TABLE.map(({ type, below }, index) => ({
    type,
    weight: below - (CHEST_TABLE[index - 1]?.below ?? 0),
  })).filter(({ type }) => types.includes(type))
  let left = roll * entries.reduce((sum, { weight }) => sum + weight, 0)
  for (const { type, weight } of entries) {
    left -= weight
    if (left < 0) return type
  }
  return entries[entries.length - 1].type
}

export function rollChestContent(
  draw: Draw,
  {
    loot,
    wave,
    weapon,
    table,
    style,
  }: {
    loot: number
    wave: number
    weapon?: boolean
    table?: string
    style?: ChestStyle
  },
): ChestContent {
  const roll = draw()
  const type = weapon
    ? 'weapon'
    : table || !style
      ? rollType(roll, table)
      : rollPlace(roll, style)
  if (type !== 'weapon') return { type }
  return {
    type,
    weaponId: pickWeaponId(draw, wave, style),
    rarity: rollRarity(draw, loot),
  }
}

/** Pickup an enemy leaves behind, or `null`. */
export function rollEnemyDrop(draw: Draw, loot: number): PickupKind | null {
  const roll = draw()
  let bound = 0
  for (const { kind, chance } of ENEMY_DROPS) {
    bound += chance * loot
    if (roll < bound) return kind
  }
  return null
}
