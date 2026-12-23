import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import { WeaponRuntime } from '../../weapons/weapon-runtime.ts'

/** Weapons the player carries besides the melee weapon, pistol included. */
export const GUN_SLOTS = 2
/** Slot index of the melee weapon; it does not count as a weapon. */
export const MELEE_SLOT = GUN_SLOTS

const isMelee = (runtime: WeaponRuntime) => runtime.definition.delivery.type === 'melee'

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
  declare reloadDur: any
  declare fireCd: number
  declare reloadT: number
  declare switchDelay: any
  declare swingDur: any
  declare weapons: any
  declare lastGun: number | null
  declare switchFireCooldown: number
  /**
   * @param {object} [options]
   * @param {number} [options.switchDelay]
   * @param {number} [options.switchFireCooldown]
   */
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
    /** @type {import('../../weapons/weapon-runtime.ts').WeaponRuntime[]} */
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
   *
   * @returns {import('../../weapons/weapon-runtime.ts').WeaponRuntime|null}
   */
  get current(): import('../../weapons/weapon-runtime.ts').WeaponRuntime | null {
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
   *
   * @param {import('../../weapons/weapon-registry.ts').WeaponRegistry} registry
   * @param {string} definitionId
   * @param {object} [options]
   * @param {number} [options.rarityIdx]
   * @param {number} [options.ammoFactor]
   * @param {readonly string[]} [options.mods]
   * @returns {{ added: boolean, upgraded: boolean, ammoAdded: number, equipped: boolean, weapon: object, dropped: object|null }}
   */
  giveWeapon(
    registry: import('../../weapons/weapon-registry.ts').WeaponRegistry,
    definitionId: string,
    { rarityIdx = 0, ammoFactor = 1, mods = [] }: { rarityIdx?: number; ammoFactor?: number; mods?: readonly string[] } = {},
  ): { added: boolean; upgraded: boolean; ammoAdded: number; equipped: boolean; weapon: object; dropped: object | null } {
    const existing = this.weapons.find((weapon: { id: string }) => weapon?.id === definitionId)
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
      (other: WeaponRuntime) =>
        !other ||
        other === runtime ||
        runtime.definition.stats.tier > other.definition.stats.tier,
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
   * Add an already created runtime to a fresh inventory (run start), without
   * the auto-equip rule of `giveWeapon`.
   *
   * @param {import('../../weapons/weapon-runtime.ts').WeaponRuntime} runtime
   * @returns {boolean} `false` when no slot is free for it.
   */
  pushStartingWeapon(runtime: import('../../weapons/weapon-runtime.ts').WeaponRuntime): boolean {
    const slot = this.#freeSlot(runtime)
    if (slot === null) return false
    this.weapons[slot] = runtime
    if (!this.current) this.#hold(slot)
    return true
  }

  #freeSlot(runtime: any) {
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
   * @param {number} index
   * @param {object} [options]
   * @param {boolean} [options.silent]
   * @returns {boolean} Whether the current weapon changed.
   */
  select(index: number, { silent = false }: { silent?: boolean } = {}): boolean {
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
   * @param {number} direction `+1` next, `-1` previous.
   * @returns {boolean}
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
   *
   * @param {readonly string[]} [mods]
   * @returns {{ started: boolean, empty: boolean, instant: boolean }}
   */
  beginReload(mods: readonly string[] = []): { started: boolean; empty: boolean; instant: boolean } {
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
   * @returns {boolean} Whether a weapon was reloaded.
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
   *
   * @param {number} dt
   * @returns {{ reloadFinished: boolean }}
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
   * @param {number} cooldown Already modified by the fire rate mod.
   */
  consumeShot(cooldown: number) {
    const weapon = this.current
    if (!weapon) return
    weapon.consumeRound()
    this.fireCd = cooldown
  }
}
