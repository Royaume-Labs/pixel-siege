import { WEAPONS } from '../data/weapons.ts'
import {
  LEGACY_COMBAT_TUNING,
  LEGACY_WEAPON_PROFILES,
} from '../data/weapon-profiles.ts'
import { LEGACY_WEAPON_PRESENTATION } from '../data/weapon-presentation.ts'
import { CAPABILITY_KINDS, CapabilityRegistry } from './capability-registry.ts'
import { BUILTIN_DELIVERIES } from './capabilities/deliveries.ts'
import { BUILTIN_MODIFIERS } from './capabilities/modifiers.ts'
import { BUILTIN_PAYLOADS } from './capabilities/payloads.ts'
import { BUILTIN_TRIGGERS } from './capabilities/triggers.ts'
import type {
  CapabilityDescriptor,
  LegacyWeaponRow,
  WeaponDefinition,
  WeaponPresentation,
} from './types.ts'
import { defineWeapon } from './weapon-definition.ts'
import { WeaponRegistry } from './weapon-registry.ts'

/**
 * Build a capability registry preloaded with every built-in capability
 * (triggers, deliveries, modifiers, payloads).
 *
 * @returns {CapabilityRegistry}
 */
export function createDefaultCapabilityRegistry(): CapabilityRegistry {
  const capabilities = new CapabilityRegistry()
  for (const [id, capability] of Object.entries(BUILTIN_TRIGGERS)) {
    capabilities.register(CAPABILITY_KINDS.TRIGGER, id, capability)
  }
  for (const [id, capability] of Object.entries(BUILTIN_DELIVERIES)) {
    capabilities.register(CAPABILITY_KINDS.DELIVERY, id, capability)
  }
  for (const [id, capability] of Object.entries(BUILTIN_MODIFIERS)) {
    capabilities.register(CAPABILITY_KINDS.MODIFIER, id, capability)
  }
  for (const [id, capability] of Object.entries(BUILTIN_PAYLOADS)) {
    capabilities.register(CAPABILITY_KINDS.PAYLOAD, id, capability)
  }
  return capabilities
}

type LegacyProfile = (typeof LEGACY_WEAPON_PROFILES)[string]

function buildLegacyPayload(row: LegacyWeaponRow): CapabilityDescriptor[] {
  const damage = { type: 'damage' }
  if (row.melee) {
    return [
      damage,
      {
        type: 'knockback',
        strength: row.melee.knock,
        duration: LEGACY_COMBAT_TUNING.meleeKnockDuration,
      },
    ]
  }
  const blast = row.rocket ?? row.thrown
  if (!blast) return [damage]
  return [damage, { type: 'explode', radius: blast.radius, damagePlayer: 0 }]
}

function buildLegacyDelivery(row: LegacyWeaponRow, profile: LegacyProfile) {
  const delivery: CapabilityDescriptor = { ...profile.delivery }
  if (row.rocket) {
    delivery.speed = row.rocket.speed
    delivery.gravity = LEGACY_COMBAT_TUNING.projectileGravity
    delivery.life = LEGACY_COMBAT_TUNING.projectileLife
    delivery.minY = LEGACY_COMBAT_TUNING.projectileMinY
    delivery.damageMultiplier = row.rocket.dmg / row.dmg
  }
  if (row.tesla) {
    delivery.chainRange = LEGACY_COMBAT_TUNING.teslaChainRange
    delivery.chainFalloff = LEGACY_COMBAT_TUNING.teslaChainFalloff
  }
  return delivery
}

function buildLegacyModifiers(profile: LegacyProfile) {
  const modifiers = (profile.modifiers ?? []) as CapabilityDescriptor[]
  return modifiers.map((modifier) => {
    if (modifier.type === 'pellet-falloff') {
      return {
        ...modifier,
        maxDistance: LEGACY_COMBAT_TUNING.shotgunFalloffDistance,
        minFactor: LEGACY_COMBAT_TUNING.shotgunFalloffFloor,
      }
    }
    return { ...modifier }
  })
}

/**
 * Build the SDK definition of one legacy weapon row from `data/weapons.ts`.
 *
 * @param row A frozen row of `WEAPONS`.
 */
export function buildLegacyWeaponDefinition(
  row: LegacyWeaponRow,
): WeaponDefinition {
  const profile = LEGACY_WEAPON_PROFILES[row.id]
  if (!profile) {
    throw new RangeError(`No SDK profile for legacy weapon "${row.id}"`)
  }
  const presentation = (LEGACY_WEAPON_PRESENTATION[row.id] ??
    {}) as WeaponPresentation

  return defineWeapon({
    id: row.id,
    legacy: row,
    stats: {
      damage: row.dmg,
      cooldown: row.cd,
      auto: row.auto,
      mag: row.mag,
      ammoMax: row.ammoMax,
      reload: row.reload,
      spread: row.spread,
      pellets: row.pellets,
      recoil: row.recoil,
      tier: row.tier,
      moveMul: row.moveMul ?? 1,
      zoom: row.zoom ?? 1,
      pierce: row.pierce ?? 0,
      sfx: row.sfx,
      color: row.color,
      rocket: row.rocket,
      tesla: row.tesla,
      melee: row.melee,
      thrown: row.thrown,
    },
    trigger: profile.trigger,
    delivery: buildLegacyDelivery(row, profile),
    modifiers: buildLegacyModifiers(profile),
    payload: buildLegacyPayload(row),
    presentation: {
      ...presentation,
      rarityAssets: { ...(presentation.rarityAssets ?? {}) },
    },
  })
}

/**
 * SDK definitions of the 12 legacy weapons, in legacy order.
 */
export function buildLegacyWeaponDefinitions(): WeaponDefinition[] {
  return WEAPONS.map((row) => buildLegacyWeaponDefinition(row))
}

/**
 * Create a weapon registry containing the 12 legacy weapons.
 *
 * @param {object} [options]
 * @param {CapabilityRegistry} [options.capabilities] Custom capability
 *   registry; defaults to the built-in capabilities. Pass an existing one to
 *   add custom capabilities before building the arsenal.
 * @returns {WeaponRegistry}
 */
export function createWeaponRegistry({
  capabilities,
}: { capabilities?: CapabilityRegistry } = {}): WeaponRegistry {
  const registry = new WeaponRegistry({
    capabilities: capabilities ?? createDefaultCapabilityRegistry(),
  })
  for (const definition of buildLegacyWeaponDefinitions()) {
    registry.register(definition)
  }
  return registry
}
