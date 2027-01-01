import { CHEST_RARITY_BOUNDS, ENEMY_DROPS, LOOT, PLACE_FAVOUR, PLACE_LOOT, PLACE_QUALITY, PLACE_WEAPONS, type ChestRewardType, type PickupKind } from "@/game/data/loot"
import { KNIFE_ID, WEAPONS } from "@/game/data/weapons"
import { isInPlay, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { ChestStyle } from "@/game/data/loot-models"

/** Pure reward resolution; every draw comes from the caller's stream. */
export type Draw = () => number

export interface ChestContent {
  type: ChestRewardType | (string & {})
  weaponId?: string
  rarity?: number
}

export const rollRarity = (draw: Draw, loot: number) => {
  const roll = draw() / Math.max(0.5, loot)
  return CHEST_RARITY_BOUNDS.filter((bound) => roll < bound).length
}

/** Best weapon tier a chest may hold at a wave. */
export const tierCap = (wave: number) => LOOT.tierByWave.findLast((step) => wave >= step.wave)?.tier ?? LOOT.tierByWave[0].tier

/** Every weapon a run can give: what a player without a profile may find. */
const ALL_WEAPONS = Object.keys(KINGDOM_ARMS)

/**
 * Weighted by tier and wave. In the chest of a place, the weapons above the
 * tier of the wave are left out and those of the place weigh more. Only the
 * weapons open to the player are drawn: all of them by default.
 */
export const pickWeaponId = (draw: Draw, wave: number, style?: ChestStyle, unlocked: readonly string[] = ALL_WEAPONS) => {
  const favoured = style && PLACE_WEAPONS[style]
  const cap = style ? tierCap(wave) : Infinity
  const pool = Object.values(WEAPONS)
    .filter(({ id }) => isInPlay(id) && unlocked.includes(id))
    .filter((row) => (row.tier ?? 0) <= cap && !(style && row.id === KNIFE_ID))
    .map(({ id, type, tier = 0 }) => {
      if (id === LOOT.starterWeapon.id) return LOOT.starterWeapon

      const weight = (LOOT.tierWeights[tier] ?? 0.5) * (tier <= 1 ? 1.2 : 1) * (1 + wave * (tier >= 3 ? 0.1 : 0.02))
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

  return pool.at(-1)?.id ?? unlocked[0] ?? LOOT.starterWeapon.id
}

const rollPlace = (roll: number, style: ChestStyle): ChestRewardType => {
  const entries = Object.entries(PLACE_LOOT[style]) as [ChestRewardType, number][]
  let left = roll * entries.reduce((sum, [, weight]) => sum + weight, 0)

  for (const [type, weight] of entries) {
    left -= weight

    if (left < 0) return type
  }

  return entries[entries.length - 1][0]
}

export const rollChestContent = (
  draw: Draw,
  {
    loot,
    wave,
    weapon,
    unlocked,
    style,
  }: {
    loot: number
    wave: number
    /** A weapon for sure, where the chest of that place holds any. */
    weapon?: boolean
    /** The weapons open to the player; all by default. */
    unlocked?: readonly string[]
    style: ChestStyle
  },
): ChestContent => {
  const roll = draw()
  const type = weapon && PLACE_LOOT[style].weapon !== undefined ? "weapon" : rollPlace(roll, style)

  if (type !== "weapon") return { type }

  return {
    type,
    weaponId: pickWeaponId(draw, wave, style, unlocked),
    rarity: rollRarity(draw, loot * PLACE_QUALITY[style]),
  }
}

/** Pickup an enemy leaves behind, or `null`. */
export const rollEnemyDrop = (draw: Draw, loot: number): PickupKind | null => {
  const roll = draw()
  let bound = 0

  for (const { kind, chance } of ENEMY_DROPS) {
    bound += chance * loot

    if (roll < bound) return kind
  }

  return null
}
