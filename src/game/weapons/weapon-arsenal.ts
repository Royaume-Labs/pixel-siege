import { WEAPONS } from "@/game/data/weapons"
import { COMBAT_TUNING, WEAPON_PROFILES } from "@/game/data/weapon-profiles"
import { WEAPON_PRESENTATION } from "@/game/data/weapon-presentation"
import { CAPABILITY_KINDS, CapabilityRegistry } from "@/game/weapons/capability-registry"
import { BUILTIN_DELIVERIES } from "@/game/weapons/capabilities/deliveries"
import { BUILTIN_MODIFIERS } from "@/game/weapons/capabilities/modifiers"
import { BUILTIN_PAYLOADS } from "@/game/weapons/capabilities/payloads"
import { BUILTIN_TRIGGERS } from "@/game/weapons/capabilities/triggers"
import type { CapabilityDescriptor, WeaponRow, WeaponDefinition } from "@/game/weapons/types"
import { defineWeapon } from "@/game/weapons/weapon-definition"
import { WeaponRegistry } from "@/game/weapons/weapon-registry"

/**
 * Build a capability registry preloaded with every built-in capability
 * (triggers, deliveries, modifiers, payloads).
 */
export const createDefaultCapabilityRegistry = (): CapabilityRegistry => {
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

type Profile = (typeof WEAPON_PROFILES)[string]

const buildPayload = (row: WeaponRow): CapabilityDescriptor[] => {
  const damage = { type: "damage" }

  if (row.melee) {
    return [damage, { type: "knockback", strength: row.melee.knock, duration: COMBAT_TUNING.meleeKnockDuration }]
  }

  const blast = row.rocket ?? row.thrown

  if (!blast) return [damage]

  return [damage, { type: "explode", radius: blast.radius, damagePlayer: 0 }]
}

const buildDelivery = (row: WeaponRow, profile: Profile) => {
  const delivery: CapabilityDescriptor = { ...profile.delivery }

  if (row.rocket) {
    delivery.speed = row.rocket.speed
    delivery.gravity = COMBAT_TUNING.projectileGravity
    delivery.life = COMBAT_TUNING.projectileLife
    delivery.minY = COMBAT_TUNING.projectileMinY
    delivery.damageMultiplier = row.rocket.dmg / row.dmg
  }

  if (row.tesla) {
    delivery.chainRange = COMBAT_TUNING.teslaChainRange
    delivery.chainFalloff = COMBAT_TUNING.teslaChainFalloff
  }

  return delivery
}

const buildModifiers = (profile: Profile) => {
  const modifiers = (profile.modifiers ?? []) as CapabilityDescriptor[]
  return modifiers.map((modifier) => {
    if (modifier.type === "pellet-falloff") {
      return { ...modifier, maxDistance: COMBAT_TUNING.shotgunFalloffDistance, minFactor: COMBAT_TUNING.shotgunFalloffFloor }
    }

    return { ...modifier }
  })
}

/** Definition of one weapon, from its row in `data/weapons.ts`. */
export const buildWeaponDefinition = (row: WeaponRow): WeaponDefinition => {
  const profile = WEAPON_PROFILES[row.id]

  if (!profile) {
    throw new RangeError(`No profile for weapon "${row.id}"`)
  }

  return defineWeapon({
    id: row.id,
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
    delivery: buildDelivery(row, profile),
    modifiers: buildModifiers(profile),
    payload: buildPayload(row),
    presentation: WEAPON_PRESENTATION[row.id],
  })
}

/** Definitions of every weapon, in the order of the table. */
export const buildWeaponDefinitions = (): WeaponDefinition[] => {
  return WEAPONS.map((row) => buildWeaponDefinition(row))
}

/**
 * Registry of every weapon.
 *
 * @param options.capabilities Capabilities to build them on; the built-in ones by
 *   default.
 */
export const createWeaponRegistry = ({ capabilities }: { capabilities?: CapabilityRegistry } = {}): WeaponRegistry => {
  const registry = new WeaponRegistry({ capabilities: capabilities ?? createDefaultCapabilityRegistry() })

  for (const definition of buildWeaponDefinitions()) {
    registry.register(definition)
  }

  return registry
}
