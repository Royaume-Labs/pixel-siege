import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.js'

/**
 * Weapon inventory and firing state owned by the player.
 *
 * Mirrors the legacy per-player weapon fields (`P.weapons`, `P.curW`,
 * `P.fireCd`, `P.reloadT`, `P.reloadDur`, `P.swapT`, `P.swingT`,
 * `P.swingDur`) and the inventory rules of `giveWeapon`, `switchWeapon`,
 * `cycleWeapon`, `beginReload` and `finishReload`.
 *
 * The component holds state and rules local to the capability. It never
 * reads input, never fires a weapon and never emits events: `CombatSystem`
 * drives it and publishes the resulting facts.
 */
export class Weaponry {
  /**
   * @param {object} [options]
   * @param {number} [options.switchDelay]
   * @param {number} [options.switchFireCooldown]
   */
  constructor({
    switchDelay = LEGACY_COMBAT_TUNING.switchDelay,
    switchFireCooldown = LEGACY_COMBAT_TUNING.switchFireCooldown,
  } = {}) {
    this.switchDelay = switchDelay
    this.switchFireCooldown = switchFireCooldown
    this.reset()
  }

  /**
   * Restore every per-run field to its initial value.
   */
  reset() {
    /** @type {import('../../weapons/weapon-runtime.js').WeaponRuntime[]} */
    this.weapons = []
    this.curW = 0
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
   * @returns {import('../../weapons/weapon-runtime.js').WeaponRuntime|null}
   */
  get current() {
    return this.weapons[this.curW] ?? null
  }

  get length() {
    return this.weapons.length
  }

  /**
   * Create a runtime from the registry and add it to the inventory, applying
   * the legacy `giveWeapon` rules: upgrade when the rarity is higher, refill
   * reserve ammo for a duplicate, otherwise add and auto-equip when it is the
   * best tier.
   *
   * @param {import('../../weapons/weapon-registry.js').WeaponRegistry} registry
   * @param {string} definitionId
   * @param {object} [options]
   * @param {number} [options.rarityIdx]
   * @param {number} [options.ammoFactor]
   * @param {readonly string[]} [options.mods]
   * @returns {{ added: boolean, upgraded: boolean, ammoAdded: number, equipped: boolean }}
   */
  giveWeapon(
    registry,
    definitionId,
    { rarityIdx = 0, ammoFactor = 1, mods = [] } = {},
  ) {
    const existing = this.weapons.find((weapon) => weapon.id === definitionId)
    if (existing) {
      if (existing.upgradeRarity(rarityIdx)) {
        return {
          added: false,
          upgraded: true,
          ammoAdded: 0,
          equipped: false,
          weapon: existing,
        }
      }
      const ammoAdded = existing.refillDuplicateAmmo()
      return {
        added: false,
        upgraded: false,
        ammoAdded,
        equipped: false,
        weapon: existing,
      }
    }

    const runtime = registry.createInstance(definitionId, {
      rarityIdx,
      ammoFactor,
      mods,
    })
    this.weapons.push(runtime)
    let equipped = false
    if (this.weapons.length > 1) {
      let bestIdx = 0
      for (let i = 1; i < this.weapons.length; i++) {
        if (
          this.weapons[i].definition.stats.tier >
          this.weapons[bestIdx].definition.stats.tier
        ) {
          bestIdx = i
        }
      }
      if (this.weapons[bestIdx] === runtime) {
        this.select(bestIdx, { silent: true })
        equipped = true
      }
    }
    return {
      added: true,
      upgraded: false,
      ammoAdded: 0,
      equipped,
      weapon: runtime,
    }
  }

  /**
   * Add an already created runtime to a fresh inventory (run start), without
   * the auto-equip rule of `giveWeapon`.
   *
   * @param {import('../../weapons/weapon-runtime.js').WeaponRuntime} runtime
   */
  pushStartingWeapon(runtime) {
    this.weapons.push(runtime)
    if (this.curW >= this.weapons.length) this.curW = 0
  }

  /**
   * Legacy `switchWeapon(i, silent)`.
   *
   * @param {number} index
   * @param {object} [options]
   * @param {boolean} [options.silent]
   * @returns {boolean} Whether the current weapon changed.
   */
  select(index, { silent = false } = {}) {
    if (index < 0 || index >= this.weapons.length) return false
    if (index === this.curW && !silent) return false
    this.curW = index
    this.reloadT = 0
    this.swapT = this.switchDelay
    this.fireCd = Math.max(this.fireCd, this.switchFireCooldown)
    return true
  }

  /**
   * Legacy `cycleWeapon(d)`: cycle only when the player owns several weapons.
   *
   * @param {number} direction `+1` next, `-1` previous.
   * @returns {boolean}
   */
  cycle(direction) {
    if (this.weapons.length < 2) return false
    const next =
      (this.curW + direction + this.weapons.length) % this.weapons.length
    return this.select(next)
  }

  /**
   * Legacy `beginReload()`. Returns an outcome descriptor so the combat
   * system can emit the matching fact and sound request.
   *
   * @param {readonly string[]} [mods]
   * @returns {{ started: boolean, empty: boolean, instant: boolean }}
   */
  beginReload(mods = []) {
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
  finishReload() {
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
  tick(dt) {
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
  consumeShot(cooldown) {
    const weapon = this.current
    if (!weapon) return
    weapon.consumeRound()
    this.fireCd = cooldown
  }
}
