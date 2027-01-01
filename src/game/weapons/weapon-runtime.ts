import { RARITIES } from "@/game/data/rarities"
import { tuneCap, tuneFactor, type Tunes, type TuneStat } from "@/game/data/stations"
import type { SoundDefinition } from "@/game/data/sounds"
import { reloadSound, shotSound } from "@/game/weapons/attachment-sounds"
import { withAttachments, type AttachmentLoadout } from "@/game/weapons/attachments"
import { duplicateAmmoRefill, fireRateMultiplier, magazineSize, reloadMultiplier, reserveSize, startingAmmo } from "@/game/weapons/weapon-modifiers"
import type { TriggerState, WeaponDefinition } from "@/game/weapons/types"

const RARITY_INDEX = new Map(RARITIES.map((rarity, index) => [rarity.id, index]))

/**
 * One weapon in a hand: ammunition, rarity, magazine and trigger. The definition
 * stays shared.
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
  declare initialAmmo: number
  declare ammoMax: number
  declare level: number
  declare rarityIdx: number
  #tunes: Tunes = {}
  #attachments: AttachmentLoadout = {}
  /** The levels and what the attachments add, kept as long as neither changes: nothing is merged in the loop. */
  #effective: Tunes | null = null
  /** The sounds of the shot and of the reload as what is mounted makes them, kept as long as it stays the same. */
  #sounds: {
    shot: SoundDefinition | undefined
    reload: SoundDefinition | undefined
  } | null = null
  /**
   * What the weapon went through, kept with it wherever it travels: picked
   * up, thrown, saved or sent to the server. `boughtWave` and `boughtPrice`
   * say of a weapon bought at the armoury that it can still be sold back.
   */
  tags: Record<string, number | string> = {}
  /**
   * A weapon is born whole: its magazine is sized once by its rarity, the mods
   * of its carrier, the levels bought for it and what is mounted on it.
   *
   * @param options.definition Frozen weapon definition.
   * @param options.rarityIdx Index in `data/rarities.ts`.
   * @param options.ammoFactor Difficulty starting ammo multiplier.
   * @param options.mods Mods applied at creation.
   * @param options.tunes Levels bought at the workbench.
   * @param options.attachments What is mounted on it.
   */
  constructor({
    definition,
    rarityIdx = 0,
    ammoFactor = 1,
    mods = [],
    tunes,
    attachments,
  }: {
    definition?: WeaponDefinition
    rarityIdx?: number
    ammoFactor?: number
    mods?: readonly string[]
    tunes?: Tunes
    attachments?: AttachmentLoadout
  }) {
    if (!definition || typeof definition !== "object") {
      throw new TypeError("WeaponRuntime requires a definition")
    }

    const rarity = RARITIES[rarityIdx]

    if (!rarity) {
      throw new RangeError(`Unknown rarity index: ${rarityIdx}`)
    }
    if (!Number.isFinite(ammoFactor) || ammoFactor < 0) {
      throw new RangeError("WeaponRuntime ammoFactor must be non-negative")
    }

    this.definition = definition
    this.id = definition.id
    this.rarityIdx = rarityIdx
    this.rarity = rarity
    /** Damage factor of the rarity. */
    this.damageMul = rarity.mul
    this.level = 0
    this.#tunes = { ...tunes }
    this.#attachments = { ...attachments }
    const baseAmmoMax = definition.stats.ammoMax ?? Infinity
    this.ammoMax = reserveSize(baseAmmoMax, mods)
    this.magSize = this.magazine(mods)
    this.mag = this.magSize
    this.ammo = startingAmmo(baseAmmoMax, ammoFactor, mods)
    this.initialAmmo = this.ammo
    /** Per-instance trigger state (burst counters, toggles…). */
    this.triggerState = {}
  }

  /** Levels bought at the workbench. */
  get tunes(): Tunes {
    return this.#tunes
  }

  set tunes(tunes: Tunes) {
    this.#tunes = tunes
    this.#effective = null
  }

  /** What is mounted on the weapon, by mount: the class gives them, and a save keeps them. */
  get attachments(): AttachmentLoadout {
    return this.#attachments
  }

  set attachments(mounted: AttachmentLoadout) {
    this.#attachments = mounted
    this.#effective = null
    this.#sounds = null
  }

  /** The characteristics of the weapon as it fights: its levels of workbench and what its attachments add. */
  get effective(): Tunes {
    return (this.#effective ??= withAttachments(this.#tunes, this.#attachments))
  }

  /** The sound of its shot as what it carries makes it: its own without an attachment that sounds. */
  get shotSound(): SoundDefinition | undefined {
    this.#sounds ??= { shot: shotSound(this.id, this.#attachments), reload: reloadSound(this.id, this.#attachments) }
    return this.#sounds.shot
  }

  /** The sound of its reload as what it carries makes it: its own without an attachment that sounds. */
  get reloadSound(): SoundDefinition | undefined {
    this.#sounds ??= { shot: shotSound(this.id, this.#attachments), reload: reloadSound(this.id, this.#attachments) }
    return this.#sounds.reload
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
   * Upgrade to a higher rarity. The magazine keeps its size.
   *
   * @returns Whether the rarity was upgraded.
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
   * Refill the reserve with a duplicate of the weapon.
   *
   * @returns Ammunition actually added.
   */
  refillDuplicateAmmo(): number {
    if (this.ammoMax === Infinity || this.ammo >= this.ammoMax) return 0

    const before = this.ammo
    this.ammo = Math.min(this.ammoMax, this.ammo + duplicateAmmoRefill(this.ammoMax))
    return this.ammo - before
  }

  /**
   * Refill the reserve.
   *
   * @returns Ammunition actually added.
   */
  addAmmo(amount: number): number {
    if (this.ammoMax === Infinity) return 0
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("Ammo amount must be a non-negative finite number")
    }
    if (this.ammo >= this.ammoMax) return 0

    const before = this.ammo
    this.ammo = Math.min(this.ammoMax, this.ammo + amount)
    return this.ammo - before
  }

  /**
   * Cooldown between two shots after the fire rate modifier.
   */
  shotCooldown(mods: readonly string[]): number {
    return this.definition.stats.cooldown * fireRateMultiplier(mods) * tuneFactor(this.effective, "rate")
  }

  /**
   * Reload duration after the fast reload modifier.
   */
  reloadDuration(mods: readonly string[]): number {
    return (this.definition.stats.reload || 1) * reloadMultiplier(mods) * tuneFactor(this.effective, "reload")
  }

  /** Magazine of this weapon with its rarity, the mods and what it fights with; `tunes` says what another set of levels would give. A weapon without a magazine has none, whatever is mounted. */
  magazine(mods: readonly string[], tunes: Tunes = this.effective) {
    const base = this.definition.stats.mag

    if (base === undefined) return Infinity

    return Math.round(magazineSize(base, this.rarity, mods) * tuneFactor(tunes, "magazine"))
  }

  /**
   * What is mounted on the weapon changed: its magazine takes the size the
   * mount gives, and the rounds in it stay, within that size.
   */
  refit(mods: readonly string[]) {
    this.magSize = this.magazine(mods)
    if (this.mag > this.magSize) this.mag = this.magSize
    return this
  }

  /**
   * Fit the sizes baked at creation to the mods of the player taking it.
   * A weapon put on the ground before or after a mod keeps the share it has.
   */
  applyCarrierMods(mods: readonly string[]) {
    const magSize = this.magazine(mods)

    if (Number.isFinite(this.magSize) && Number.isFinite(magSize) && magSize !== this.magSize) {
      const earlier = this.magSize
      this.magSize = magSize
      this.mag = earlier > 0 ? Math.round((this.mag * magSize) / earlier) : magSize
    }

    if (Number.isFinite(this.magSize)) this.mag = Math.min(this.magSize, this.mag)

    const ammoMax = reserveSize(this.definition.stats.ammoMax ?? Infinity, mods)

    if (Number.isFinite(this.ammoMax) && Number.isFinite(ammoMax) && ammoMax !== this.ammoMax) {
      const earlier = this.ammoMax
      this.ammoMax = ammoMax
      this.ammo = earlier > 0 ? Math.round((this.ammo * ammoMax) / earlier) : this.ammo
      this.initialAmmo = earlier > 0 ? Math.round((this.initialAmmo * ammoMax) / earlier) : this.initialAmmo
    } else if (!Number.isFinite(ammoMax)) {
      this.ammoMax = ammoMax
    }

    if (Number.isFinite(this.ammoMax)) {
      this.ammo = Math.min(this.ammoMax, this.ammo)
      this.initialAmmo = Math.min(this.ammoMax, this.initialAmmo)
    }
  }

  /**
   * One more level on a characteristic. The rarity of the weapon says how
   * many it may reach.
   *
   * @returns False when it is already at its last.
   */
  tune(stat: TuneStat, mods: readonly string[]) {
    const level = this.tunes[stat] ?? 0

    if (level >= tuneCap(this.rarityIdx)) return false

    this.tunes = { ...this.tunes, [stat]: level + 1 }

    if (stat === "magazine" && this.magSize !== Infinity) {
      this.magSize = this.magazine(mods)
      this.mag = this.magSize
    }

    return true
  }

  /**
   * Consume one round of the magazine. Returns the remaining magazine.
   */
  consumeRound(): number {
    if (this.mag !== Infinity) this.mag -= 1
    return this.mag
  }

  /**
   * Whether the instance belongs to a known rarity identifier.
   */
  static rarityIndex(rarityId: string): number {
    const index = RARITY_INDEX.get(rarityId)

    if (index === undefined) {
      throw new RangeError(`Unknown rarity identifier: "${rarityId}"`)
    }

    return index
  }
}
