import { LOOT, MOD_TIMERS } from '../../data/loot.ts'
import type { Player } from '../../entities/player/player.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { WeaponRuntime } from '../../weapons/weapon-runtime.ts'
import type { ChestContent } from './loot-rolls.ts'

/** What a reward may change. */
export interface RewardContext {
  player: Player
  weapons: WeaponRegistry
  ammoFactor: number
  addScore(points: number): void
  /** Put a replaced weapon on the ground. */
  drop?(weapon: WeaponRuntime): void
}

export type Reward = (context: RewardContext, content: ChestContent) => void

const factor = (player: Player, mod: string, value: number) =>
  player.mods.includes(mod) ? value : 1

export function shieldDuration(mods: readonly string[]) {
  return (
    MOD_TIMERS.shieldDuration +
    (mods.includes('shieldplus') ? MOD_TIMERS.shieldDurationBonus : 0)
  )
}

function heal(player: Player, amount: number) {
  player.heal(Math.round(amount * factor(player, 'siphon', LOOT.siphonFactor)))
}

function addAmmo(player: Player, ratio: number, min = 0) {
  for (const weapon of player.weaponry.weapons) {
    if (!weapon || weapon.ammoMax === Infinity) continue
    weapon.addAmmo(
      Math.round(
        Math.max(min, weapon.ammoMax * ratio) *
          factor(player, 'scavenger', LOOT.scavengerFactor),
      ),
    )
  }
}

/** Ground pickups (legacy `collectPickup`). */
export const PICKUP_REWARDS: Readonly<Record<string, Reward>> = {
  health: ({ player }) => heal(player, LOOT.pickup.health),
  apple: ({ player }) => heal(player, LOOT.pickup.apple),
  ammo: ({ player }) =>
    addAmmo(player, LOOT.pickup.ammoRatio, LOOT.pickup.ammoMin),
  shield: ({ player }) => {
    player.shieldCd = 0
    player.shieldT = Math.max(player.shieldT, shieldDuration(player.mods))
  },
}

/** Chest contents (legacy `grantChest`). */
export const CHEST_REWARDS: Readonly<Record<string, Reward>> = {
  weapon: ({ player, weapons, ammoFactor, drop }, { weaponId, rarity }) => {
    const { dropped } = player.weaponry.giveWeapon(weapons, weaponId!, {
      rarityIdx: rarity,
      ammoFactor,
      mods: player.mods,
    })
    if (dropped) drop?.(dropped)
  },
  ammo: ({ player }) => addAmmo(player, LOOT.chest.ammoRatio),
  health: ({ player }) => heal(player, LOOT.chest.health),
  shield: ({ player }) => {
    player.shieldCd = 0
  },
  points: ({ addScore }) => addScore(LOOT.chest.points),
  maxhp: ({ player }) => {
    player.maxHp += LOOT.chest.maxHp
    player.heal(LOOT.chest.maxHp)
  },
}
