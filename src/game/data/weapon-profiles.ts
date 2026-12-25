import { ARSENAL } from './arsenal.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** A catalogue weapon fires as its base does; some wrap what they hit. */
function withArsenal(profiles: Record<string, WeaponProfile>) {
  for (const { id, base, binds, effects: extra, projectile } of ARSENAL) {
    // The knife has attacks of its own: a bat or a swatter just swings.
    const profile =
      base === 'axe'
        ? { ...profiles[base], trigger: { type: 'automatic' } }
        : profiles[base]
    const effects = [
      ...(binds ? [{ type: 'bind', buildup: 0.5, duration: 3 }] : []),
      ...(extra ?? []),
    ]
    profiles[id] = {
      ...profile,
      ...(projectile
        ? { delivery: { ...profile.delivery, ...projectile } }
        : {}),
      ...(effects.length > 0
        ? {
            payload: [...(profile.payload ?? [{ type: 'damage' }]), ...effects],
          }
        : {}),
    }
  }
  return profiles
}

/** Hold to wind up a long throw, right button for a short lob. */
const THROWN = {
  trigger: { type: 'charge', seconds: 1.2, lob: 0.15 },
  delivery: {
    type: 'projectile',
    minSpeed: 8,
    speed: 24,
    lift: 4,
    gravity: 14,
    life: 2.5,
    minY: 0.05,
  },
}

/** Choice of one SDK capability, plus its own configuration. */
export interface CapabilityChoice {
  type: string
  [key: string]: unknown
}

export interface WeaponProfile {
  trigger: CapabilityChoice
  delivery: CapabilityChoice
  modifiers?: CapabilityChoice[]
  payload?: CapabilityChoice[]
}

/**
 * Behaviour profiles of the 12 legacy weapons, expressed as compositions of
 * SDK capabilities. Only the structural choice of capabilities lives here;
 * every numeric value is read from the legacy `WEAPONS` rows in
 * `data/weapons.ts` when the arsenal definitions are built.
 */
export const LEGACY_WEAPON_PROFILES: Readonly<Record<string, WeaponProfile>> =
  deepFreeze(
    withArsenal({
      pistol: {
        trigger: { type: 'tap' },
        delivery: { type: 'hitscan' },
      },
      smg: {
        trigger: { type: 'automatic' },
        delivery: { type: 'hitscan' },
      },
      shotgun: {
        trigger: { type: 'tap' },
        delivery: { type: 'hitscan' },
        modifiers: [{ type: 'pellet-falloff' }],
      },
      rifle: {
        trigger: { type: 'automatic' },
        delivery: { type: 'hitscan' },
      },
      sniper: {
        trigger: { type: 'tap' },
        delivery: { type: 'hitscan' },
      },
      railgun: {
        trigger: { type: 'tap' },
        delivery: { type: 'hitscan' },
      },
      minigun: {
        trigger: { type: 'automatic' },
        delivery: { type: 'hitscan' },
      },
      rocket: {
        trigger: { type: 'tap' },
        delivery: { type: 'projectile' },
      },
      flamer: {
        trigger: { type: 'automatic' },
        delivery: { type: 'flame-cone' },
      },
      tesla: {
        trigger: { type: 'automatic' },
        delivery: { type: 'chain-lightning' },
      },
      axe: {
        trigger: { type: 'knife' },
        delivery: { type: 'melee' },
      },
      duals: {
        trigger: { type: 'automatic' },
        delivery: { type: 'hitscan' },
      },
      grenade: THROWN,
      molotov: THROWN,
    }),
  )

/**
 * Legacy combat tuning values that are not part of the weapon table: traced
 * from `legacy/pixel-siege-3d.html` (`spawnRocket`, `updateRockets`,
 * `doFlamer`, `doMelee`, `explode`, `tryFire`, `switchWeapon`, `beginReload`).
 */
export const LEGACY_COMBAT_TUNING = deepFreeze({
  maxRange: 160,
  pierceStep: 0.15,
  pierceMaxIterations: 6,
  projectileGravity: 2,
  projectileLife: 4,
  projectileMinY: 0.2,
  rocketExplosionWorldDamage: 110,
  flamerRays: 3,
  flamerSpreadFactor: 1.6,
  flamerEnemyDamageFactor: 0.9,
  flamerWorldDamageFactor: 0.6,
  meleeKnockDuration: 0.18,
  meleeWorldRangeBonus: 1.0,
  meleeBeamLife: 0.12,
  meleeBeamThickness: 0.05,
  teslaConeDot: 0.55,
  teslaChainRange: 9.5,
  teslaChainFalloff: 0.72,
  shotgunFalloffDistance: 26,
  shotgunFalloffFloor: 0.35,
  switchDelay: 0.22,
  switchFireCooldown: 0.12,
  emptyClickCooldown: 0.3,
  recoilCap: 1.2,
  recoilVisualFactor: 4,
  recoilPitchFactor: 0.16,
  recoilPitchMin: 0.6,
  recoilPitchRange: 0.4,
})
