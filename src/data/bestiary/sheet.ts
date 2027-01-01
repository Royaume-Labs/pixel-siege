import type { ZombieSpec } from "@/types/bestiary"

/** The tuning every zombie of the game shares, as far as the figures of a sheet go. */
const TUNING = {
  hpPerWave: 0.07,
  speedPerWave: 0.012,
  /** Waves of growth after which health and speed stop rising. */
  maxHpSteps: 39,
  maxSpeedSteps: 14,
  /** Melee reach beyond the body radius, in metres. */
  meleeReach: 0.9,
  meleeCooldown: 1.15,
  heavyMeleeCooldown: 1.6,
  /** Sight distance, in metres. */
  sightDistance: 60,
} as const

/** Damage multiplier of a shot to the head. */
const HEADSHOT = 3

/** Most of its health one weapon hit may take from a zombie. */
export const MAX_HIT_SHARE = 0.6

const growth = (wave: number, perWave: number, cap: number) => 1 + Math.min(Math.max(0, wave - 1), cap) * perWave

/** The fighting figures of a zombie, from what the game really uses: normal difficulty, one player. */
export const zombieSheet = (spec: ZombieSpec, wave = 1) => {
  const cooldown = (spec.heavy ? TUNING.heavyMeleeCooldown : TUNING.meleeCooldown) / 3
  const reach = spec.radius + TUNING.meleeReach
  const hp = (at: number) => Math.round(spec.hp * growth(at, TUNING.hpPerWave, TUNING.maxHpSteps))
  const damages = spec.attacks.map(({ damage }) => Math.round(spec.dmg * damage))
  return {
    hpMin: hp(1),
    hpMax: hp(wave),
    damageMin: Math.min(...damages),
    damageMax: Math.max(...damages),
    speed: spec.speed * growth(wave, TUNING.speedPerWave, TUNING.maxSpeedSteps),
    /** Blows per second while in reach. */
    attackRate: spec.attacks.length / spec.attacks.reduce((sum, attack) => sum + attack.duration + cooldown, 0),
    detection: TUNING.sightDistance,
    reach,
    /** Seconds between two blows. */
    cooldown,
    reward: spec.score,
    headshot: HEADSHOT,
    attacks: spec.attacks.map((attack) => {
      const blow = spec.lore.blows[attack.clip] as readonly [string, string]
      return {
        name: blow[0],
        description: blow[1],
        damage: Math.round(spec.dmg * attack.damage),
        reach: reach + attack.reach,
        cooldown: attack.duration + cooldown,
        launches: attack.launch > 0,
        pushes: attack.push >= 1.5,
      }
    }),
  }
}

export type ZombieSheet = ReturnType<typeof zombieSheet>
