import { START_LOADOUT } from '../../data/loadout.js'
import { WEAPONS } from '../../data/weapons.js'

/**
 * Weapons carried by the player and which one is in hand. Holds no input and
 * fires nothing: ammunition only changes once a combat system drives it.
 */
export class Loadout {
  /** @param {readonly { id: string, model: string, assetId: string }[]} [slots] */
  constructor(slots = START_LOADOUT) {
    this.items = slots.map((slot) => {
      const definition = WEAPONS.find((weapon) => weapon.id === slot.id)
      return {
        ...slot,
        definition,
        magazine: definition.mag,
        reserve: definition.ammoMax,
      }
    })
    this.activeSlot = 0
  }

  /** @returns The weapon in hand. */
  get current() {
    return this.items[this.activeSlot]
  }

  /**
   * @param {number} slot Zero-based slot index.
   * @returns {boolean} Whether the weapon in hand changed.
   */
  select(slot) {
    if (!this.items[slot] || slot === this.activeSlot) return false
    this.activeSlot = slot
    return true
  }

  /**
   * @param {number} direction `+1` next slot, `-1` previous, wrapping.
   * @returns {boolean} Whether the weapon in hand changed.
   */
  cycle(direction) {
    const count = this.items.length
    return this.select((this.activeSlot + Math.sign(direction) + count) % count)
  }
}
