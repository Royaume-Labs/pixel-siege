import {
  CHEST_RARITY_BOUNDS,
  CHEST_TABLE,
  ENEMY_DROPS,
  LOOT,
  type ChestRewardType,
  type PickupKind,
} from '../../data/loot.ts'
import { WEAPONS } from '../../data/weapons.ts'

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

export function pickWeaponId(draw: Draw, wave: number) {
  const pool = Object.values(WEAPONS).map(({ id, tier = 0 }) => {
    if (id === LOOT.starterWeapon.id) return LOOT.starterWeapon
    const weight =
      (LOOT.tierWeights[tier] ?? 0.5) *
      (tier <= 1 ? 1.2 : 1) *
      (1 + wave * (tier >= 3 ? 0.1 : 0.02))
    return { id, weight }
  })
  let roll = draw() * pool.reduce((sum, { weight }) => sum + weight, 0)
  for (const { id, weight } of pool) {
    roll -= weight
    if (roll <= 0) return id
  }
  return 'smg'
}

export function rollChestContent(
  draw: Draw,
  { loot, wave, weapon }: { loot: number; wave: number; weapon?: boolean },
): ChestContent {
  const roll = draw()
  const type = weapon
    ? 'weapon'
    : CHEST_TABLE.find(({ below }) => roll < below)!.type
  if (type !== 'weapon') return { type }
  return {
    type,
    weaponId: pickWeaponId(draw, wave),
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
