import { describe, expect, it } from 'vitest'

import { GrenadeHand, PIN_SECONDS, THROW_SECONDS } from '@/game/systems/combat/grenade-hand'

const idle = { pressed: false, held: false }
const press = { pressed: true, held: true }
const hold = { pressed: false, held: true }

describe('GrenadeHand', () => {
  it('stays in the hand until the trigger is pressed', () => {
    const hand = new GrenadeHand()
    hand.toggle(2)
    expect(hand.update(1, idle)).toBe(false)
    expect(hand.phase).toBe('held')
  })

  it('is not taken out without grenades', () => {
    const hand = new GrenadeHand()
    hand.toggle(0)
    expect(hand.phase).toBeNull()
  })

  it('leaves once when let go, then empties the hand', () => {
    const hand = new GrenadeHand()
    hand.toggle(1)
    hand.update(0.1, press)
    expect(hand.update(2, hold)).toBe(false)
    expect(hand.phase).toBe('aiming')
    hand.update(0.01, idle)
    expect(hand.phase).toBe('thrown')
    expect(hand.update(0.2, idle)).toBe(true)
    expect(hand.update(0.1, idle)).toBe(false)
    hand.update(THROW_SECONDS, idle)
    expect(hand.phase).toBeNull()
  })

  it('pulls the pin before the throw of a short click', () => {
    const hand = new GrenadeHand()
    hand.toggle(1)
    hand.update(0.1, press)
    hand.update(0.05, idle)
    expect(hand.phase).toBe('aiming')
    hand.update(PIN_SECONDS, idle)
    expect(hand.phase).toBe('thrown')
  })

  it('is put away by the key, pin and all', () => {
    const hand = new GrenadeHand()
    hand.toggle(1)
    hand.update(0.1, press)
    hand.toggle(1)
    expect(hand.phase).toBeNull()
  })
})
