import { RARITIES } from '../data/rarities.ts'
import {
  TUNE_LEVELS,
  tuneFactor,
  type Tunes,
  type TuneStat,
} from '../data/stations.ts'
import {
  duplicateAmmoRefill,
  fireRateMultiplier,
  magazineSize,
  reloadMultiplier,
  startingAmmo,
} from './weapon-modifiers.ts'
import type { TriggerState, WeaponDefinition } from './types.ts'

const RARITY_INDEX = new Map(
  RARITIES.map((rarity, index) => [rarity.id, index]),
)

/**
 * Runtime state of one weapon instance owned by an actor.
 *
 * The definition stays immutable and shared; ammunition, rarity, magazine and
 * trigger state live here, mirroring the legacy `makeWeaponInstance` object
 * (`def`, `rar`, `magSize`, `mag`, `ammo`, `dmgMulV`, `level`).
 */
export class WeaponRuntime {
  declare ammo: number
  declare mag: number
  declare definition: WeaponDefinition
  declare magSize: number
  declare rarity: (typeof RARITIES)[number]
  declare id: string
  declare damageMul: number
  declare triggerState: TriggerState
  /** Index of the load picked, for a weapon that has several. */
  mode = 0
  declare initialAmmo: number
  declare ammoMax: number
  declare level: number
  declare rarityIdx: number
  /** Levels bought at the workbench. */
  tunes: Tunes = {}
  /**
   * @param {object} options
   * @param {object} options.definition Frozen weapon definition.
   * @param {number} [options.rarityIdx] Index in `data/rarities.ts`.
   * @param {number} [options.ammoFactor] Difficulty starting ammo multiplier.
   * @param {readonly string[]} [options.mods] Mods applied at creation.
   */
  constructor({
    definition,
    rarityIdx = 0,
    ammoFactor = 1,
    mods = [],
  }: {
    definition?: WeaponDefinition
    rarityIdx?: number
    ammoFactor?: number
    mods?: readonly string[]
  }) {
    if (!definition || typeof definition !== 'object') {
      throw new TypeError('WeaponRuntime requires a definition')
    }
    const rarity = RARITIES[rarityIdx]
    if (!rarity) {
      throw new RangeError(`Unknown rarity index: ${rarityIdx}`)
    }
    if (!Number.isFinite(ammoFactor) || ammoFactor < 0) {
      throw new RangeError('WeaponRuntime ammoFactor must be non-negative')
    }

    this.definition = definition
    this.id = definition.id
    this.rarityIdx = rarityIdx
    this.rarity = rarity
    /** Legacy `dmgMulV`: damage multiplier of the current rarity. */
    this.damageMul = rarity.mul
    this.level = 0
    this.ammoMax = definition.stats.ammoMax ?? Infinity
    const pack = definition.stats.pack
    this.magSize =
      pack ?? magazineSize(definition.stats.mag ?? Infinity, rarity, mods)
    this.mag = this.magSize
    this.ammo = pack ? 0 : startingAmmo(this.ammoMax, ammoFactor, mods)
    this.initialAmmo = this.ammo
    /** Per-instance trigger state (burst counters, toggles…). */
    this.triggerState = {}
  }

  /**
   * Reset the runtime to a fresh instance state (same definition, rarity and
   * creation options).
   */
  reset() {
    this.mag = this.magSize
    this.ammo = this.initialAmmo
    this.triggerState = {}
  }

  /**
   * Upgrade to a higher rarity. Legacy `giveWeapon` only raises the damage
   * multiplier and the rarity reference; the magazine size is not recomputed.
   *
   * @param {number} rarityIdx
   * @returns {boolean} Whether the rarity was upgraded.
   */
  upgradeRarity(rarityIdx: number): boolean {
    const rarity = RARITIES[rarityIdx]
    if (!rarity) {
      throw new RangeError(`Unknown rarity index: ${rarityIdx}`)
    }
    if (rarity.mul <= this.damageMul) return false
    this.rarityIdx = rarityIdx
    this.rarity = rarity
    this.damageMul = rarity.mul
    return true
  }

  /**
   * Refill reserve ammunition for a duplicate pickup. Legacy `giveWeapon`:
   * `ammo = Math.min(def.ammoMax, ammo + Math.round(ammoMax * 0.35))`.
   *
   * @returns {number} Ammunition actually added.
   */
  refillDuplicateAmmo(): number {
    if (this.ammoMax === Infinity) return 0
    const before = this.ammo
    this.ammo = Math.min(
      this.ammoMax,
      this.ammo +
        (this.definition.stats.pack ?? duplicateAmmoRefill(this.ammoMax)),
    )
    return this.ammo - before
  }

  /**
   * Refill reserve ammunition (supply pickups, future progression systems).
   *
   * @param {number} amount
   * @returns {number} Ammunition actually added.
   */
  addAmmo(amount: number): number {
    if (this.ammoMax === Infinity) return 0
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Ammo amount must be a non-negative finite number')
    }
    const before = this.ammo
    this.ammo = Math.min(this.ammoMax, this.ammo + amount)
    return this.ammo - before
  }

  /**
   * Cooldown between two shots after the legacy fire rate modifier.
   *
   * @param {readonly string[]} mods
   * @returns {number}
   */
  shotCooldown(mods: readonly string[]): number {
    return (
      this.definition.stats.cooldown *
      fireRateMultiplier(mods) *
      tuneFactor(this.tunes, 'rate')
    )
  }

  /**
   * Reload duration after the legacy fast reload modifier.
   *
   * @param {readonly string[]} mods
   * @returns {number}
   */
  reloadDuration(mods: readonly string[]): number {
    return (
      (this.definition.stats.reload || 1) *
      reloadMultiplier(mods) *
      tuneFactor(this.tunes, 'reload')
    )
  }

  /** Magazine of this weapon with its rarity, the mods and its tunes. */
  magazine(mods: readonly string[], tunes: Tunes = this.tunes) {
    const base = this.definition.stats.mag
    if (base === undefined || this.definition.stats.pack) return this.magSize
    return Math.round(
      magazineSize(base, this.rarity, mods) * tuneFactor(tunes, 'magazine'),
    )
  }

  /**
   * One more level on a characteristic.
   *
   * @returns False when it is already at its last.
   */
  tune(stat: TuneStat, mods: readonly string[]) {
    const level = this.tunes[stat] ?? 0
    if (level >= TUNE_LEVELS) return false
    this.tunes = { ...this.tunes, [stat]: level + 1 }
    if (stat === 'magazine' && this.magSize !== Infinity) {
      this.magSize = this.magazine(mods)
      this.mag = this.magSize
    }
    return true
  }

  /**
   * Consume one round of the magazine. Returns the remaining magazine.
   *
   * @returns {number}
   */
  consumeRound(): number {
    if (this.mag !== Infinity) this.mag -= 1
    return this.mag
  }

  /**
   * Whether the instance belongs to a known rarity identifier.
   *
   * @param {string} rarityId
   * @returns {boolean}
   */
  static rarityIndex(rarityId: string): number {
    const index = RARITY_INDEX.get(rarityId)
    if (index === undefined) {
      throw new RangeError(`Unknown rarity identifier: "${rarityId}"`)
    }
    return index
  }
}
