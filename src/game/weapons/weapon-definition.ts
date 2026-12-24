import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type {
  CapabilityDescriptor,
  WeaponConfig,
  WeaponDefinition,
  WeaponStats,
} from './types.ts'

/**
 * Weapon definition contract of the SDK.
 *
 * A definition separates immutable configuration from runtime state:
 *
 * - `stats`: numeric tuning shared by the pipeline and the HUD (damage,
 *   cooldown, magazine, spread, pellets, pierce, range, movement multiplier,
 *   zoom, tier, recoil).
 * - `trigger`: capability describing when the trigger fires (`type` plus
 *   capability-specific configuration).
 * - `delivery`: capability describing how the attack reaches its target
 *   (`hitscan`, `melee`, `projectile`, `flame-cone`, `chain-lightning`, or
 *   any custom registered delivery).
 * - `modifiers`: ordered list of shot modifiers applied before delivery
 *   (`pellet-falloff`, `pierce`, or any custom registered modifier).
 * - `payload`: one payload capability or an ordered list of payload
 *   capabilities applied to every hit (`damage`, `explode`, `bind`,
 *   `knockback`, or any custom registered payload).
 * - `presentation`: external asset references and visual configuration,
 *   including optional per-rarity assets (`rarityAssets`). Gameplay never
 *   reads this block; the render layer resolves it.
 * - `legacy`: optional reference to the frozen legacy data row this weapon
 *   was built from (`data/weapons.ts`).
 */

const NUMBER_FIELDS: readonly Exclude<
  keyof WeaponStats,
  'auto' | 'sfx' | 'color' | 'rocket' | 'flamer' | 'tesla' | 'melee'
>[] = Object.freeze([
  'damage',
  'cooldown',
  'spread',
  'pellets',
  'pierce',
  'recoil',
  'tier',
  'moveMul',
  'zoom',
  'mag',
  'ammoMax',
  'reload',
])

function assertNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
}

function assertCapabilityDescriptor(
  descriptor: CapabilityDescriptor,
  label: string,
) {
  if (!descriptor || typeof descriptor !== 'object') {
    throw new TypeError(`${label} must be a capability descriptor object`)
  }
  assertNonEmptyString(descriptor.type, `${label}.type`)
}

/**
 * Normalize the payload configuration to an ordered, non-empty list.
 */
export function normalizePayloads(
  payload?: CapabilityDescriptor | readonly CapabilityDescriptor[] | null,
): readonly CapabilityDescriptor[] {
  if (payload === undefined || payload === null) {
    return [{ type: 'damage' }]
  }
  // Array.isArray does not narrow readonly arrays.
  const list = (
    Array.isArray(payload) ? payload : [payload]
  ) as readonly CapabilityDescriptor[]
  if (list.length === 0) {
    throw new RangeError('A weapon payload list must not be empty')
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
export function defineWeapon(config: WeaponConfig): WeaponDefinition {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Weapon definition must be an object')
  }
  assertNonEmptyString(config.id, 'Weapon id')
  if (!config.stats || typeof config.stats !== 'object') {
    throw new TypeError(`Weapon "${config.id}" requires a stats object`)
  }
  const stats = { ...config.stats }
  for (const field of NUMBER_FIELDS) {
    if (stats[field] === undefined) continue
    if (typeof stats[field] !== 'number' || Number.isNaN(stats[field])) {
      throw new TypeError(
        `Weapon "${config.id}" stats.${field} must be a number`,
      )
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
    assertCapabilityDescriptor(
      modifiers[i],
      `Weapon "${config.id}" modifiers[${i}]`,
    )
  }

  const payload = normalizePayloads(config.payload)
  const presentation = {
    ...(config.presentation ?? {}),
    rarityAssets: { ...(config.presentation?.rarityAssets ?? {}) },
  }

  const definition = {
    id: config.id,
    stats,
    trigger: { ...config.trigger },
    delivery: { ...config.delivery },
    modifiers,
    payload,
    presentation,
    legacy: config.legacy ?? null,
    tags: config.tags ? [...config.tags] : [],
  }

  return deepFreeze(definition)
}
