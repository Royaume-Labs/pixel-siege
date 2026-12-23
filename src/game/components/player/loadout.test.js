import { describe, expect, it } from 'vitest'
import { Loadout } from './loadout.js'

describe('Loadout', () => {
  it('starts on the first gun with full ammunition', () => {
    const loadout = new Loadout()
    expect(loadout.current.id).toBe('rifle')
    expect(loadout.current.magazine).toBe(30)
    expect(loadout.current.reserve).toBe(240)
  })

  it('selects a filled slot only', () => {
    const loadout = new Loadout()
    expect(loadout.select(0)).toBe(false)
    expect(loadout.select(7)).toBe(false)
    expect(loadout.select(2)).toBe(true)
    expect(loadout.current.id).toBe('axe')
  })

  it('cycles both ways and wraps', () => {
    const loadout = new Loadout()
    loadout.cycle(-1)
    expect(loadout.activeSlot).toBe(2)
    loadout.cycle(1)
    expect(loadout.activeSlot).toBe(0)
  })
})
