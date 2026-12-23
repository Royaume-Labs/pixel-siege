/**
 * Structured damage sources and the single damage routing helper.
 *
 * Every weapon hit ends in `Actor.isAttacked(damage, source)`. The `source`
 * passed by the combat layer is a structured, frozen damage source carrying
 * the attacker actor, the weapon identifier, the damage type and the rarity.
 * Systems that listen to `actor-hit` / `actor-killed` read the attribution
 * with `resolveDamageAttacker(source)`, which also accepts a bare actor source
 * (environmental or legacy callers).
 */

export const DAMAGE_TYPES = Object.freeze({
  HITSCAN: 'hitscan',
  PROJECTILE: 'projectile',
  EXPLOSION: 'explosion',
  MELEE: 'melee',
  FIRE: 'fire',
  CHAIN: 'chain',
  STATUS: 'status',
  ENVIRONMENT: 'environment',
})

/**
 * @typedef {object} DamageSource
 * @property {object|null} attacker Actor that caused the damage.
 * @property {string|null} weaponId Weapon definition identifier.
 * @property {string|null} rarity Rarity identifier of the weapon instance.
 * @property {string} damageType One of `DAMAGE_TYPES`.
 */

/**
 * Build a frozen structured damage source.
 *
 * @param {object} [options]
 * @param {object|null} [options.attacker]
 * @param {string|null} [options.weaponId]
 * @param {string|null} [options.rarity]
 * @param {string} [options.damageType]
 * @returns {DamageSource}
 */
export function createDamageSource({
  attacker = null,
  weaponId = null,
  rarity = null,
  damageType = DAMAGE_TYPES.HITSCAN,
}: { attacker?: object | null; weaponId?: string | null; rarity?: string | null; damageType?: string } = {}): DamageSource {
  return Object.freeze({ attacker, weaponId, rarity, damageType })
}

/**
 * Extract the actor behind a damage source, whether it is a structured source
 * or a bare actor / `null`.
 *
 * @param {object|null|undefined} source
 * @returns {object|null}
 */
export function resolveDamageAttacker(source: object | null | undefined): object | null {
  if (!source) return null
  if (Object.prototype.hasOwnProperty.call(source, 'attacker')) {
    return source.attacker ?? null
  }
  return source
}

/**
 * Route damage through the single actor damage entry point.
 *
 * @param {{ isAttacked: (damage: number, source: unknown) => number }} target
 * @param {number} amount Positive damage after all caller modifiers.
 * @param {object|null} source Structured damage source or actor.
 * @returns {number} Damage actually applied.
 */
export function applyDamage(target: { isAttacked: (damage: number, source: unknown) => number }, amount: number, source: object | null = null): number {
  if (!target || typeof target.isAttacked !== 'function') {
    throw new TypeError('Damage target must expose isAttacked(damage, source)')
  }
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Damage amount must be a non-negative finite number')
  }
  return target.isAttacked(amount, source)
}
