import { deepFreeze } from "@/shared/utils/deep-freeze"
import type { CapabilityDescriptor, WeaponConfig, WeaponDefinition, WeaponStats } from "@/game/weapons/types"

/**
 * What a weapon is, apart from its state in a hand (`WeaponRuntime`):
 *
 * - `stats`: its numbers;
 * - `trigger`: when it fires;
 * - `delivery`: how the attack reaches its target;
 * - `modifiers`: what changes the shot before it leaves;
 * - `payload`: what it does to what it hits;
 * - `presentation`: its sound and the look of its shots.
 *
 * Triggers, deliveries, modifiers and payloads are names in the capability
 * registry.
 */

const NUMBER_FIELDS: readonly Exclude<keyof WeaponStats, "auto" | "sfx" | "color" | "rocket" | "tesla" | "melee">[] = Object.freeze([
  "damage",
  "cooldown",
  "spread",
  "pellets",
  "pierce",
  "recoil",
  "tier",
  "moveMul",
  "zoom",
  "mag",
  "ammoMax",
  "reload",
])

const assertNonEmptyString = (value: unknown, label: string) => {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
}

const assertCapabilityDescriptor = (descriptor: CapabilityDescriptor, label: string) => {
  if (!descriptor || typeof descriptor !== "object") {
    throw new TypeError(`${label} must be a capability descriptor object`)
  }

  assertNonEmptyString(descriptor.type, `${label}.type`)
}

/**
 * Normalize the payload configuration to an ordered, non-empty list.
 */
export const normalizePayloads = (payload?: CapabilityDescriptor | readonly CapabilityDescriptor[] | null): readonly CapabilityDescriptor[] => {
  if (payload === undefined || payload === null) {
    return [{ type: "damage" }]
  }
  // Array.isArray does not narrow readonly arrays.
  const list = (Array.isArray(payload) ? payload : [payload]) as readonly CapabilityDescriptor[]

  if (list.length === 0) {
    throw new RangeError("A weapon payload list must not be empty")
  }

  for (let i = 0; i < list.length; i++) {
    assertCapabilityDescriptor(list[i], `payload[${i}]`)
  }

  return list
}

/**
 * Validate and freeze a weapon definition.
 *
 * @returns Frozen weapon definition.
 */
export const defineWeapon = (config: WeaponConfig): WeaponDefinition => {
  if (!config || typeof config !== "object") {
    throw new TypeError("Weapon definition must be an object")
  }

  assertNonEmptyString(config.id, "Weapon id")

  if (!config.stats || typeof config.stats !== "object") {
    throw new TypeError(`Weapon "${config.id}" requires a stats object`)
  }

  const stats = { ...config.stats }

  for (const field of NUMBER_FIELDS) {
    if (stats[field] === undefined) continue
    if (typeof stats[field] !== "number" || Number.isNaN(stats[field])) {
      throw new TypeError(`Weapon "${config.id}" stats.${field} must be a number`)
    }
  }

  if (stats.damage === undefined) {
    throw new TypeError(`Weapon "${config.id}" requires stats.damage`)
  }
  if (stats.cooldown === undefined) {
    throw new TypeError(`Weapon "${config.id}" requires stats.cooldown`)
  }

  stats.damage ||= 0

  assertCapabilityDescriptor(config.trigger, `Weapon "${config.id}" trigger`)
  assertCapabilityDescriptor(config.delivery, `Weapon "${config.id}" delivery`)

  const modifiers = config.modifiers ? [...config.modifiers] : []

  for (let i = 0; i < modifiers.length; i++) {
    assertCapabilityDescriptor(modifiers[i], `Weapon "${config.id}" modifiers[${i}]`)
  }

  const payload = normalizePayloads(config.payload)

  const definition = {
    id: config.id,
    stats,
    trigger: { ...config.trigger },
    delivery: { ...config.delivery },
    modifiers,
    payload,
    presentation: { ...config.presentation },
    tags: config.tags ? [...config.tags] : [],
  }

  return deepFreeze(definition)
}
