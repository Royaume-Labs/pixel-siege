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
import { BUILTIN_STATUSES } from './capabilities/status.ts'
import { BUILTIN_TRIGGERS } from './capabilities/triggers.ts'
import { defineWeapon } from './weapon-definition.ts'
import { WeaponRegistry } from './weapon-registry.ts'

/**
 * Build a capability registry preloaded with every built-in capability
 * (triggers, deliveries, modifiers, payloads, statuses).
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
  for (const [id, capability] of Object.entries(BUILTIN_STATUSES)) {
    capabilities.register(CAPABILITY_KINDS.STATUS, id, capability)
  }
  return capabilities
}

function buildLegacyPayload(row: object, profile: { trigger?: { type: string }; delivery?: { [key: string]: unknown; type: string }; modifiers?: object[] | undefined; payload: any }) {
  if (row.melee) {
    return [
      { type: 'damage' },
      {
        type: 'knockback',
        strength: row.melee.knock,
        duration: LEGACY_COMBAT_TUNING.meleeKnockDuration,
      },
    ]
  }
  if (row.rocket) {
    return [
      { type: 'damage' },
      {
        type: 'explode',
        radius: row.rocket.radius,
        damagePlayer: 0,
        damageWorld: LEGACY_COMBAT_TUNING.rocketExplosionWorldDamage,
      },
    ]
  }
  return profile.payload ?? [{ type: 'damage' }]
}

function buildLegacyDelivery(row: object, profile: { trigger?: { type: string }; delivery: any; modifiers?: object[] | undefined; payload?: object[] | undefined }) {
  const delivery = { ...profile.delivery }
  if (row.rocket) {
    delivery.speed = row.rocket.speed
    delivery.gravity = LEGACY_COMBAT_TUNING.projectileGravity
    delivery.life = LEGACY_COMBAT_TUNING.projectileLife
    delivery.minY = LEGACY_COMBAT_TUNING.projectileMinY
    delivery.damageMultiplier = row.rocket.dmg / row.dmg
  }
  if (row.flamer) {
    delivery.rays = LEGACY_COMBAT_TUNING.flamerRays
    delivery.spreadFactor = LEGACY_COMBAT_TUNING.flamerSpreadFactor
  }
  if (row.tesla) {
    delivery.chainRange = LEGACY_COMBAT_TUNING.teslaChainRange
    delivery.chainFalloff = LEGACY_COMBAT_TUNING.teslaChainFalloff
  }
  return delivery
}

function buildLegacyModifiers(profile: { trigger?: { type: string }; delivery?: { [key: string]: unknown; type: string }; modifiers: any; payload?: object[] | undefined }) {
  return (profile.modifiers ?? []).map((modifier: { type: string }) => {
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
 * Build the SDK definition of one legacy weapon row from `data/weapons.js`.
 *
 * @param {object} row A frozen row of `WEAPONS`.
 * @returns {Readonly<object>}
 */
export function buildLegacyWeaponDefinition(row: object): Readonly<object> {
  const profile = LEGACY_WEAPON_PROFILES[row.id]
  if (!profile) {
    throw new RangeError(`No SDK profile for legacy weapon "${row.id}"`)
  }
  const presentation = LEGACY_WEAPON_PRESENTATION[row.id] ?? {}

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
      flamer: row.flamer,
      tesla: row.tesla,
      melee: row.melee,
    },
    trigger: profile.trigger,
    delivery: buildLegacyDelivery(row, profile),
    modifiers: buildLegacyModifiers(profile),
    payload: buildLegacyPayload(row, profile),
    presentation: {
      ...presentation,
      rarityAssets: { ...(presentation.rarityAssets ?? {}) },
    },
  })
}

/**
 * SDK definitions of the 12 legacy weapons, in legacy order.
 *
 * @returns {Readonly<object>[]}
 */
export function buildLegacyWeaponDefinitions(): Readonly<object>[] {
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
export function createWeaponRegistry({ capabilities }: { capabilities?: CapabilityRegistry } = {}): WeaponRegistry {
  const registry = new WeaponRegistry({
    capabilities: capabilities ?? createDefaultCapabilityRegistry(),
  })
  for (const definition of buildLegacyWeaponDefinitions()) {
    registry.register(definition)
  }
  return registry
}
