import { ARSENAL } from "@/game/data/arsenal"
import { KNIFE_ID } from "@/game/data/weapons"
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** A catalogue weapon fires as its base does. */
const withArsenal = (profiles: Record<string, WeaponProfile>) => {
  for (const { id, base } of ARSENAL) {
    const profile = profiles[base]!
    // The knife has attacks of its own: another blade just swings.
    profiles[id] = base === KNIFE_ID ? { ...profile, trigger: { type: "automatic" } } : profile
  }

  return profiles
}

/** Choice of one capability, plus its own configuration. */
export interface CapabilityChoice {
  type: string
  [key: string]: unknown
}

export interface WeaponProfile {
  trigger: CapabilityChoice
  delivery: CapabilityChoice
  modifiers?: CapabilityChoice[]
}

/** Capabilities each weapon is made of. Its numbers are in `data/weapons.ts`. */
export const WEAPON_PROFILES: Readonly<Record<string, WeaponProfile>> = deepFreeze(
  withArsenal({
    pistol: {
      trigger: { type: "tap" },
      delivery: { type: "hitscan" },
    },
    smg: {
      trigger: { type: "automatic" },
      delivery: { type: "hitscan" },
    },
    shotgun: {
      trigger: { type: "tap" },
      delivery: { type: "hitscan" },
      modifiers: [{ type: "pellet-falloff" }],
    },
    rifle: {
      trigger: { type: "automatic" },
      delivery: { type: "hitscan" },
    },
    sniper: {
      trigger: { type: "tap" },
      delivery: { type: "hitscan" },
    },
    railgun: {
      trigger: { type: "tap" },
      delivery: { type: "hitscan" },
    },
    minigun: {
      trigger: { type: "automatic" },
      delivery: { type: "hitscan" },
    },
    rocket: {
      trigger: { type: "tap" },
      delivery: { type: "projectile" },
    },
    tesla: {
      trigger: { type: "automatic" },
      delivery: { type: "chain-lightning" },
    },
    axe: {
      trigger: { type: "knife" },
      delivery: { type: "melee" },
    },
    grenade: {
      trigger: { type: "tap" },
      delivery: { type: "projectile", speed: 24, lift: 4, gravity: 14, life: 2.5, minY: 0.05 },
    },
  }),
)

/** Combat values shared by every weapon. */
export const COMBAT_TUNING = deepFreeze({
  /** How far a bullet goes, in metres: the width of the kingdom (750 m from its middle to its edge), which is also as far as the camera draws, so nothing in sight is out of reach. */
  maxRange: 1500,
  pierceStep: 0.15,
  pierceMaxIterations: 6,
  projectileGravity: 2,
  projectileLife: 4,
  projectileMinY: 0.2,
  meleeKnockDuration: 0.18,
  /** Share of a blow of a blade that the zombies behind the first one take. */
  meleeGraze: 0.5,
  /** A blow of a blade that kills, or deals this much, is followed by a recovery. */
  meleeHeavyDamage: 60,
  meleeRecovery: 0.5,
  /** Share of the recovery each level of cadence takes off a blade. */
  meleeRecoveryPerLevel: 0.2,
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
