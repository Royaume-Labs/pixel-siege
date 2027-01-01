import { LOOT } from "@/game/data/loot"
import { MOD_EFFECTS } from "@/game/data/mods"
import type { Player } from "@/game/entities/player/player"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import { modLevel } from "@/game/weapons/weapon-modifiers"
import type { ChestContent } from "@/game/systems/progression/loot-rolls"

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

/** `value` at the first level of a mod; a level adds as much again. */
const factor = (player: Player, mod: string, value: number) => 1 + (value - 1) * modLevel(player.mods, mod)

const heal = (player: Player, amount: number) => {
  player.heal(Math.round(amount * factor(player, "siphon", MOD_EFFECTS.siphon.heal)))
}

const addAmmo = (player: Player, ratio: number, min = 0) => {
  for (const weapon of player.weaponry.weapons) {
    if (!weapon || weapon.ammoMax === Infinity) continue

    weapon.addAmmo(Math.round(Math.max(min, weapon.ammoMax * ratio) * factor(player, "scavenger", MOD_EFFECTS.scavenger.ammo)))
  }
}

export const PICKUP_REWARDS: Readonly<Record<string, Reward>> = {
  health: ({ player }) => heal(player, LOOT.pickup.health),
  apple: ({ player }) => heal(player, LOOT.pickup.apple),
  ammo: ({ player }) => addAmmo(player, LOOT.pickup.ammoRatio, LOOT.pickup.ammoMin),
  shield: ({ player }) => player.addGuard(LOOT.pickup.shield),
}

export const CHEST_REWARDS: Readonly<Record<string, Reward>> = {
  weapon: ({ player, weapons, ammoFactor, drop }, { weaponId, rarity }) => {
    const { dropped } = player.weaponry.giveWeapon(weapons, weaponId!, { rarityIdx: rarity, ammoFactor, mods: player.mods })
    if (dropped) drop?.(dropped)
  },
  ammo: ({ player }) => addAmmo(player, LOOT.chest.ammoRatio),
  health: ({ player }) => heal(player, LOOT.chest.health),
  shield: ({ player }) => {
    player.shieldCd = 0
    player.addGuard(LOOT.chest.shield)
  },
  points: ({ addScore }) => addScore(LOOT.chest.points),
  maxhp: ({ player }) => {
    player.maxHp += LOOT.chest.maxHp
    player.heal(LOOT.chest.maxHp)
  },
  grenade: ({ player }) => void (player.supplies.grenade += LOOT.chest.grenade),
  medkit: ({ player }) => void (player.supplies.medkit += LOOT.chest.medkit),
}
