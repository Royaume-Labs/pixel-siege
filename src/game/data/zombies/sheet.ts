/*
 * The fighting figures of a zombie, computed from what the game really uses.
 * Reference difficulty: normal, one player.
 */
import { ENEMY_TUNING } from '../enemy-behaviour-profiles.ts'
import { WOUND_TUNING } from '../wounds.ts'
import { ZOMBIES, type ZombieKind } from './index.ts'

const growth = (wave: number, perWave: number, cap: number) =>
  1 + Math.min(Math.max(0, wave - 1), cap) * perWave

export function zombieSheet(kind: ZombieKind, wave = 1) {
  const spec = ZOMBIES[kind]
  const cooldown =
    (spec.heavy
      ? ENEMY_TUNING.heavyMeleeCooldown
      : ENEMY_TUNING.meleeCooldown) / 3
  const reach = spec.radius + ENEMY_TUNING.meleeReach
  const hp = (at: number) =>
    Math.round(
      spec.hp * growth(at, ENEMY_TUNING.hpPerWave, ENEMY_TUNING.maxHpSteps),
    )
  const damages = spec.attacks.map(({ damage }) =>
    Math.round(spec.dmg * damage),
  )
  return {
    lore: spec.lore,
    hpMin: hp(1),
    hpMax: hp(wave),
    damageMin: Math.min(...damages),
    damageMax: Math.max(...damages),
    speed:
      spec.speed *
      growth(wave, ENEMY_TUNING.speedPerWave, ENEMY_TUNING.maxSpeedSteps),
    /** Blows per second while in reach. */
    attackRate:
      spec.attacks.length /
      spec.attacks.reduce((sum, a) => sum + a.duration + cooldown, 0),
    detection: ENEMY_TUNING.sightDistance,
    reach,
    cooldown,
    headshot: WOUND_TUNING.damageFactor.head,
    reward: spec.score,
    attacks: spec.attacks.map((attack) => ({
      name: spec.lore.blows[attack.clip]![0],
      description: spec.lore.blows[attack.clip]![1],
      damage: Math.round(spec.dmg * attack.damage),
      reach: reach + attack.reach,
      cooldown: attack.duration + cooldown,
      launches: attack.launch > 0,
      pushes: attack.push >= 1.5,
    })),
  }
}
