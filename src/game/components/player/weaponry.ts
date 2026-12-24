import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { WeaponRuntime } from '../../weapons/weapon-runtime.ts'

/** Weapons the player carries besides the melee weapon, pistol included. */
export const GUN_SLOTS = 2
/** Slot index of the melee weapon; it does not count as a weapon. */
export const MELEE_SLOT = GUN_SLOTS

const isMelee = (runtime: WeaponRuntime) =>
  runtime.definition.delivery.type === 'melee'

export interface GiveWeaponOptions {
  rarityIdx?: number
  ammoFactor?: number
  mods?: readonly string[]
}

export interface GiveWeaponOutcome {
  added: boolean
  upgraded: boolean
  ammoAdded: number
  equipped: boolean
  weapon: WeaponRuntime
  /** Replaced runtime, for the caller to put on the ground. */
  dropped: WeaponRuntime | null
}

export interface ReloadOutcome {
  started: boolean
  empty: boolean
  instant: boolean
}

/**
 * Weapon inventory and firing state owned by the player.
 *
 * Mirrors the legacy per-player weapon fields (`P.weapons`, `P.curW`,
 * `P.fireCd`, `P.reloadT`, `P.reloadDur`, `P.swapT`, `P.swingT`,
 * `P.swingDur`) and the inventory rules of `giveWeapon`, `switchWeapon`,
 * `cycleWeapon`, `beginReload` and `finishReload`.
 *
 * Unlike the legacy unlimited list, the loadout is fixed: `weapons` always has
 * three entries (`null` when empty), two for guns and the last for the melee
 * weapon, and `curW` is a slot index. Grenades and other equipment are not
 * weapons and never take one of these slots.
 *
 * The component holds state and rules local to the capability. It never
 * reads input, never fires a weapon and never emits events: `CombatSystem`
 * drives it and publishes the resulting facts.
 */
export class Weaponry {
  declare curW: number
  declare swingT: number
  declare swapT: number
  declare reloadDur: number
  declare fireCd: number
  declare reloadT: number
  declare switchDelay: number
  declare swingDur: number
  declare weapons: (WeaponRuntime | null)[]
  declare lastGun: number
  declare switchFireCooldown: number
  constructor({
    switchDelay = LEGACY_COMBAT_TUNING.switchDelay,
    switchFireCooldown = LEGACY_COMBAT_TUNING.switchFireCooldown,
  }: { switchDelay?: number; switchFireCooldown?: number } = {}) {
    this.switchDelay = switchDelay
    this.switchFireCooldown = switchFireCooldown
    this.reset()
  }

  /**
   * Restore every per-run field to its initial value.
   */
  reset() {
    this.weapons = [null, null, null]
    this.curW = 0
    /** Gun replaced when one is picked up while holding the melee weapon. */
    this.lastGun = 0
    this.fireCd = 0
    this.reloadT = 0
    this.reloadDur = 0
    this.swapT = 0
    this.swingT = 0
    this.swingDur = 0.3
  }

  /**
   * Current weapon runtime, or `null` when the player has no weapon.
   */
  get current(): WeaponRuntime | null {
    return this.weapons[this.curW] ?? null
  }

  /** Number of weapons owned, the melee one included. */
  get length() {
    return this.weapons.filter(Boolean).length
  }

  /**
   * Create a runtime from the registry and add it to the inventory, applying
   * the legacy `giveWeapon` rules: upgrade when the rarity is higher, refill
   * reserve ammo for a duplicate, otherwise add and auto-equip when it is the
   * best tier. When its slots are full, the new weapon replaces the one in
   * hand (the last held gun if the melee weapon is in hand) and the replaced
   * runtime is returned as `dropped` for the caller to put on the ground.
   */
  giveWeapon(
    registry: WeaponRegistry,
    definitionId: string,
    { rarityIdx = 0, ammoFactor = 1, mods = [] }: GiveWeaponOptions = {},
  ): GiveWeaponOutcome {
    const existing = this.weapons.find((weapon) => weapon?.id === definitionId)
    if (existing) {
      if (existing.upgradeRarity(rarityIdx)) {
        return {
          added: false,
          upgraded: true,
          ammoAdded: 0,
          equipped: false,
          weapon: existing,
          dropped: null,
        }
      }
      const ammoAdded = existing.refillDuplicateAmmo()
      return {
        added: false,
        upgraded: false,
        ammoAdded,
        equipped: false,
        weapon: existing,
        dropped: null,
      }
    }

    const runtime = registry.createInstance(definitionId, {
      rarityIdx,
      ammoFactor,
      mods,
    })
    const free = this.#freeSlot(runtime)
    const slot =
      free ??
      (isMelee(runtime)
        ? MELEE_SLOT
        : this.curW === MELEE_SLOT
          ? this.lastGun
          : this.curW)
    const dropped = this.weapons[slot]
    const hadCurrent = this.current !== null
    this.weapons[slot] = runtime

    const bestTier = this.weapons.every(
      (other) =>
        !other ||
        other === runtime ||
        runtime.definition.stats.tier! > other.definition.stats.tier!,
    )
    let equipped = false
    if (!hadCurrent) {
      this.#hold(slot)
    } else if (slot === this.curW || bestTier) {
      this.select(slot, { silent: true })
      equipped = true
    }
    return {
      added: true,
      upgraded: false,
      ammoAdded: 0,
      equipped,
      weapon: runtime,
      dropped,
    }
  }

  /**
   * Take a runtime lying on the ground, keeping its ammunition and rarity, and
   * hold it. A duplicate gives its rounds and its better rarity to the carried
   * weapon; otherwise a full loadout hands back the replaced runtime.
   *
   * @returns `taken` is false when a duplicate has nothing to give.
   */
  take(runtime: WeaponRuntime): {
    taken: boolean
    dropped: WeaponRuntime | null
  } {
    const slotOfSame = this.weapons.findIndex(
      (weapon) => weapon?.id === runtime.id,
    )
    const same = this.weapons[slotOfSame]
    if (same) {
      const upgraded = same.upgradeRarity(runtime.rarityIdx)
      const rounds = runtime.ammo + runtime.mag
      const added = Number.isFinite(rounds) ? same.addAmmo(rounds) : 0
      return { taken: upgraded || added > 0, dropped: null }
    }
    const slot =
      this.#freeSlot(runtime) ??
      (isMelee(runtime)
        ? MELEE_SLOT
        : this.curW === MELEE_SLOT
          ? this.lastGun
          : this.curW)
    const dropped = this.weapons[slot]
    this.weapons[slot] = runtime
    this.select(slot, { silent: true })
    return { taken: true, dropped }
  }

  /** Let go of the weapon in hand and hold the next one, if any. */
  drop(): WeaponRuntime | null {
    const dropped = this.current
    if (!dropped) return null
    this.weapons[this.curW] = null
    this.reloadT = 0
    const next = this.weapons.findIndex(Boolean)
    if (next >= 0) this.select(next)
    return dropped
  }

  /**
   * Add an already created runtime to a fresh inventory (run start), without
   * the auto-equip rule of `giveWeapon`.
   *
   * @returns `false` when no slot is free for it.
   */
  pushStartingWeapon(runtime: WeaponRuntime): boolean {
    const slot = this.#freeSlot(runtime)
    if (slot === null) return false
    this.weapons[slot] = runtime
    if (!this.current) this.#hold(slot)
    return true
  }

  #freeSlot(runtime: WeaponRuntime) {
    if (isMelee(runtime)) {
      return this.weapons[MELEE_SLOT] ? null : MELEE_SLOT
    }
    for (let i = 0; i < GUN_SLOTS; i++) {
      if (!this.weapons[i]) return i
    }
    return null
  }

  #hold(slot: number) {
    this.curW = slot
    if (slot !== MELEE_SLOT) this.lastGun = slot
  }

  /**
   * Legacy `switchWeapon(i, silent)`.
   *
   * @returns Whether the current weapon changed.
   */
  select(
    index: number,
    { silent = false }: { silent?: boolean } = {},
  ): boolean {
    if (!this.weapons[index]) return false
    if (index === this.curW && !silent) return false
    this.#hold(index)
    this.reloadT = 0
    this.swapT = this.switchDelay
    this.fireCd = Math.max(this.fireCd, this.switchFireCooldown)
    return true
  }

  /**
   * Legacy `cycleWeapon(d)`: move to the next filled slot.
   *
   * @param direction `+1` next, `-1` previous.
   */
  cycle(direction: number): boolean {
    const count = this.weapons.length
    for (let step = 1; step < count; step++) {
      const next = (this.curW + direction * step + count) % count
      if (this.weapons[next]) return this.select(next)
    }
    return false
  }

  /**
   * Legacy `beginReload()`. Returns an outcome descriptor so the combat
   * system can emit the matching fact and sound request.
   */
  beginReload(mods: readonly string[] = []): ReloadOutcome {
    const weapon = this.current
    if (!weapon) return { started: false, empty: false, instant: false }
    if (this.reloadT > 0 || weapon.mag >= weapon.magSize) {
      return { started: false, empty: false, instant: false }
    }
    if (weapon.ammo <= 0) {
      return { started: false, empty: true, instant: false }
    }
    if (weapon.definition.stats.ammoMax === Infinity) {
      weapon.mag = weapon.magSize
      return { started: false, empty: false, instant: true }
    }
    this.reloadDur = weapon.reloadDuration(mods)
    this.reloadT = this.reloadDur
    return { started: true, empty: false, instant: false }
  }

  /**
   * Legacy `finishReload()`.
   *
   * @returns Whether a weapon was reloaded.
   */
  finishReload(): boolean {
    const weapon = this.current
    if (!weapon) return false
    const need = weapon.magSize - weapon.mag
    const take = Math.min(need, weapon.ammo)
    weapon.mag += take
    weapon.ammo -= take
    return true
  }

  /**
   * Tick weapon timers for `dt` seconds; finishes a reload when its timer
   * elapses.
   */
  tick(dt: number): { reloadFinished: boolean } {
    if (this.fireCd > 0) this.fireCd = Math.max(0, this.fireCd - dt)
    if (this.swapT > 0) this.swapT = Math.max(0, this.swapT - dt)
    if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt)
    let reloadFinished = false
    if (this.reloadT > 0) {
      this.reloadT -= dt
      if (this.reloadT <= 0) {
        this.reloadT = 0
        this.finishReload()
        reloadFinished = true
      }
    }
    return { reloadFinished }
  }

  /**
   * Consume one round and arm the cooldown.
   *
   * @param cooldown Already modified by the fire rate mod.
   */
  consumeShot(cooldown: number) {
    const weapon = this.current
    if (!weapon) return
    weapon.consumeRound()
    this.fireCd = cooldown
  }
}
