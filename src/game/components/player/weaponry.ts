import { SIDEARMS } from "@/game/data/sidearms"
import type { Tunes, TuneStat } from "@/game/data/stations"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"

/** Slot of the big weapon. */
export const MAIN_SLOT = 0
/** Slot of the small one: see `data/sidearms.ts`. */
export const SIDE_SLOT = 1

const slotOf = (id: string) => (SIDEARMS.has(id) ? SIDE_SLOT : MAIN_SLOT)

const mergeTunes = (base: Tunes, next: Tunes): Tunes => {
  const merged: Tunes = { ...base }

  for (const [stat, level] of Object.entries(next) as [TuneStat, number][]) {
    if (level > (merged[stat] ?? 0)) merged[stat] = level
  }

  return merged
}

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
 * Weapons carried by the player, and their firing state.
 *
 * The loadout has two slots, a big weapon and a small one, `null` when empty;
 * `curW` is a slot index. The component never reads input, fires a weapon nor
 * emits events: `CombatSystem` drives it and publishes the facts.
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
  declare switchFireCooldown: number
  constructor({
    switchDelay = COMBAT_TUNING.switchDelay,
    switchFireCooldown = COMBAT_TUNING.switchFireCooldown,
  }: {
    switchDelay?: number
    switchFireCooldown?: number
  } = {}) {
    this.switchDelay = switchDelay
    this.switchFireCooldown = switchFireCooldown
    this.reset()
  }

  /**
   * Restore every per-run field to its initial value.
   */
  reset() {
    this.weapons = [null, null]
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
   */
  get current(): WeaponRuntime | null {
    return this.weapons[this.curW] ?? null
  }

  /** Number of weapons owned. */
  get length() {
    return this.weapons.filter(Boolean).length
  }

  /**
   * Add a weapon to the inventory: raise the rarity of one already carried,
   * refill its reserve when it is no better, otherwise take it and equip it when
   * it is of the best tier. A taken slot gives its weapon back as `dropped`, for
   * the caller to put on the ground.
   */
  giveWeapon(registry: WeaponRegistry, definitionId: string, { rarityIdx = 0, ammoFactor = 1, mods = [] }: GiveWeaponOptions = {}): GiveWeaponOutcome {
    const existing = this.weapons.find((weapon) => weapon?.id === definitionId)

    if (existing) {
      if (existing.upgradeRarity(rarityIdx)) {
        return { added: false, upgraded: true, ammoAdded: 0, equipped: false, weapon: existing, dropped: null }
      }

      const ammoAdded = existing.refillDuplicateAmmo()
      return { added: false, upgraded: false, ammoAdded, equipped: false, weapon: existing, dropped: null }
    }

    const runtime = registry.createInstance(definitionId, { rarityIdx, ammoFactor, mods })
    const slot = slotOf(definitionId)
    const dropped = this.weapons[slot]
    const hadCurrent = this.current !== null
    this.weapons[slot] = runtime

    const bestTier = this.weapons.every((other) => !other || other === runtime || runtime.definition.stats.tier! > other.definition.stats.tier!)
    let equipped = false

    if (!hadCurrent) {
      this.curW = slot
    } else if (slot === this.curW || bestTier) {
      this.select(slot, { silent: true })
      equipped = true
    }

    return { added: true, upgraded: false, ammoAdded: 0, equipped, weapon: runtime, dropped }
  }

  /**
   * Take a runtime lying on the ground, keeping its ammunition, rarity and
   * everything put into it, and hold it. A duplicate gives its rounds and its
   * better rarity to the carried weapon; otherwise it takes the place of the
   * weapon in hand, which is handed back to be left on the ground.
   *
   * @returns `taken` is false when a duplicate has nothing to give.
   */
  take(
    runtime: WeaponRuntime,
    mods: readonly string[] = [],
  ): {
    taken: boolean
    dropped: WeaponRuntime | null
  } {
    const slotOfSame = this.weapons.findIndex((weapon) => weapon?.id === runtime.id)
    const same = this.weapons[slotOfSame]

    if (same) {
      const upgraded = same.upgradeRarity(runtime.rarityIdx)
      const merged = mergeTunes(same.tunes, runtime.tunes)
      const tuned = Object.entries(merged).some(([stat, level]) => level > (same.tunes[stat as TuneStat] ?? 0))
      const magazineUp = (merged.magazine ?? 0) > (same.tunes.magazine ?? 0)
      same.tunes = merged
      // What the duplicate has mounted goes to the empty mounts of the carried one.
      const mounted = { ...runtime.attachments, ...same.attachments }
      const fitted = Object.keys(mounted).length > Object.keys(same.attachments).length
      same.attachments = mounted

      if (magazineUp && Number.isFinite(same.magSize)) {
        same.magSize = same.magazine(mods)
        same.mag = same.magSize
      }

      const rounds = runtime.ammo + runtime.mag
      const added = Number.isFinite(rounds) ? same.addAmmo(rounds) : 0
      return {
        taken: upgraded || tuned || fitted || added > 0,
        dropped: null,
      }
    }

    // The weapon in hand gives way; with nothing in hand, the first empty slot.
    const slot = this.current
      ? this.curW
      : Math.max(
          0,
          this.weapons.findIndex((weapon) => !weapon),
        )
    const dropped = this.weapons[slot] ?? null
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
   * @returns `false` when its slot is taken.
   */
  pushStartingWeapon(runtime: WeaponRuntime, slot = slotOf(runtime.id)): boolean {
    if (this.weapons[slot]) return false

    this.weapons[slot] = runtime
    if (!this.current) this.curW = slot
    return true
  }

  /** @returns Whether the current weapon changed. */
  select(index: number, { silent = false }: { silent?: boolean } = {}): boolean {
    if (!this.weapons[index]) return false
    if (index === this.curW && !silent) return false

    this.curW = index
    this.reloadT = 0
    this.swapT = this.switchDelay
    this.fireCd = Math.max(this.fireCd, this.switchFireCooldown)
    return true
  }

  /**
   * Move to the next filled slot.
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
   * Start a reload. The outcome tells the combat system which fact and sound go
   * with it.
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

  /** @returns Whether a weapon was reloaded. */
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
