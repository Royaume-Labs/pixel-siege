/**
 * Structured damage sources and the single damage routing helper.
 *
 * Every weapon hit ends in `Actor.isAttacked(damage, source)`. The `source`
 * passed by the combat layer is a structured, frozen damage source carrying
 * the attacker actor, the weapon identifier, the damage type and the rarity.
 * Systems that listen to `actor-hit` / `actor-killed` read the attribution
 * with `resolveDamageAttacker(source)`, which also accepts a bare actor source.
 */

export const DAMAGE_TYPES = Object.freeze({ HITSCAN: "hitscan", PROJECTILE: "projectile", EXPLOSION: "explosion", MELEE: "melee", CHAIN: "chain" })

export interface DamageSource {
  /** Actor that caused the damage. */
  readonly attacker: object | null
  /** Weapon definition identifier. */
  readonly weaponId: string | null
  /** Rarity identifier of the weapon instance. */
  readonly rarity: string | null
  /** One of `DAMAGE_TYPES`. */
  readonly damageType: string
  /** True of the blow of a blade that struck true. */
  readonly critical: boolean
}

export interface DamageTarget {
  isAttacked(damage: number, source: unknown): number
}

/** Build a frozen structured damage source. */
export const createDamageSource = ({
  attacker = null,
  weaponId = null,
  rarity = null,
  damageType = DAMAGE_TYPES.HITSCAN,
  critical = false,
}: Partial<DamageSource> = {}): DamageSource => {
  return Object.freeze({ attacker, weaponId, rarity, damageType, critical })
}

/**
 * Extract the actor behind a damage source, whether it is a structured source
 * or a bare actor / `null`. The bus hands `unknown`: anything else hurt nobody.
 */
export const resolveDamageAttacker = (source: unknown): object | null => {
  if (typeof source !== "object" || source === null) return null
  if (Object.prototype.hasOwnProperty.call(source, "attacker")) {
    return (source as DamageSource).attacker ?? null
  }

  return source
}

/**
 * The weapon behind what hurt an actor, as the combat layer said it; `null`
 * when a bare actor or nothing did, for the bus carries either.
 */
export const damageSourceOf = (source: unknown): DamageSource | null => {
  if (typeof source !== "object" || source === null || !Object.prototype.hasOwnProperty.call(source, "weaponId")) return null

  return source as DamageSource
}

/**
 * Route damage through the single actor damage entry point.
 *
 * @param amount Positive damage after all caller modifiers.
 * @param source Structured damage source or actor.
 * @returns Damage actually applied.
 */
export const applyDamage = (target: DamageTarget, amount: number, source: object | null = null): number => {
  if (!target || typeof target.isAttacked !== "function") {
    throw new TypeError("Damage target must expose isAttacked(damage, source)")
  }
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError("Damage amount must be a non-negative finite number")
  }

  return target.isAttacked(amount, source)
}
