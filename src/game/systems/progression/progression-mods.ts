/*
 * What the mods change in a player over time: what the one that sizes the
 * magazines keeps on the weapons, and the clocks of the shield and of
 * regeneration.
 */
import { SHIELD_RECHARGE } from "@/game/data/loot"
import { MOD_EFFECTS, type ModId } from "@/game/data/mods"
import { bigMagMultiplier, modLevel } from "@/game/weapons/weapon-modifiers"
import type { Player } from "@/game/entities/player/player"

/**
 * Grows the magazines and the reserves of the weapons of `player` to the
 * level of "bigmag" just reached, `before` its last one: the new level adds
 * to the old, as the mod's line says, and the magazines come full.
 */
export const growMagazines = (player: Player, before: number) => {
  const growth = bigMagMultiplier(player.mods) / (1 + MOD_EFFECTS.bigmag.share * before)

  for (const weapon of player.weaponry.weapons) {
    if (!weapon) continue

    if (weapon.magSize !== Infinity) {
      weapon.magSize = weapon.magazine(player.mods)
      weapon.mag = weapon.magSize
    }

    if (weapon.ammoMax !== Infinity) {
      weapon.ammoMax = Math.round(weapon.ammoMax * growth)
    }

    if (weapon.initialAmmo !== Infinity) {
      weapon.initialAmmo = Math.round(weapon.initialAmmo * growth)
    }

    if (weapon.ammo !== Infinity) {
      weapon.ammo = Math.round(weapon.ammo * growth)
    }
  }
}

/**
 * The mods whose effect is kept on what the player carries, applied when
 * their level rises, `before` being the one just left. Every other mod is
 * read where it acts.
 */
export const MODS_KEPT: Readonly<Partial<Record<ModId, (player: Player, before: number) => void>>> = { bigmag: growMagazines }

/** The clocks of the shield of a player, and the health its regeneration gives back. */
export class ShieldClock {
  #regenT = 0

  /** Advances both by `dt`; `wave` says how long the shield takes to come back once broken. */
  tick(player: Player, wave: number, dt: number) {
    if (player.shieldT > 0) {
      player.shieldT -= dt

      if (player.shieldT > 0) return

      const cooldown = Math.max(SHIELD_RECHARGE.least, SHIELD_RECHARGE.base - SHIELD_RECHARGE.perWave * wave)
      player.shieldCd = cooldown * MOD_EFFECTS.shieldplus.recharge ** modLevel(player.mods, "shieldplus")
    } else if (player.shieldCd > 0) {
      player.shieldCd = Math.max(0, player.shieldCd - dt)
    }

    // A point of health a second, by level, for whoever stands.
    const regen = MOD_EFFECTS.regen.perSecond * modLevel(player.mods, "regen")

    if (!regen || !player.alive || player.hp >= player.maxHp) return

    this.#regenT += dt

    if (this.#regenT >= 1) {
      this.#regenT -= 1
      player.heal(regen)
    }
  }
}
