import { describe, expect, it, vi } from 'vitest'
import { bindStatus } from '../weapons/capabilities/status.ts'
import { StatusEffects } from './status-effects.ts'

const BIND_CONFIG = Object.freeze({ threshold: 1, duration: 2 })

describe('StatusEffects', () => {
  it('starts empty and unrestricted', () => {
    const effects = new StatusEffects()

    expect(effects.size).toBe(0)
    expect(effects.has('bind')).toBe(false)
    expect(effects.get('bind')).toBeNull()
    expect(effects.movementScale).toBe(1)
    expect(effects.immobilized).toBe(false)
  })

  it('applies a status through its capability and stores the effect state', () => {
    const effects = new StatusEffects()

    const state = effects.apply('bind', bindStatus, BIND_CONFIG, {
      buildup: 0.5,
    })

    expect(effects.has('bind')).toBe(true)
    expect(effects.get('bind')).toBe(state)
    expect(state.buildup).toBe(0.5)
    expect(effects.size).toBe(1)
    expect(effects.movementScale).toBeCloseTo(1 - 0.75 * 0.5)
    expect(effects.immobilized).toBe(false)
  })

  it('accumulates repeated applications on the same effect', () => {
    const effects = new StatusEffects()

    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 0.5 })
    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 0.5 })

    expect(effects.size).toBe(1)
    expect(effects.get('bind')!.buildup).toBe(1)
    expect(effects.get('bind')!.immobilized).toBe(true)
    expect(effects.movementScale).toBe(0)
    expect(effects.immobilized).toBe(true)
  })

  it('uses the smallest movement scale across active effects', () => {
    const effects = new StatusEffects()
    const slowStatus = {
      create: () => ({}),
      apply: () => {},
      tick: () => {},
      movementScale: () => 0.4,
    }

    effects.apply('slow', slowStatus, {})
    expect(effects.movementScale).toBe(0.4)

    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 1 })
    expect(effects.movementScale).toBe(0)

    effects.remove('bind')
    expect(effects.movementScale).toBe(0.4)
  })

  it('ticks effects and reports the ones that expired', () => {
    const effects = new StatusEffects()
    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 0.5 })

    expect(effects.tick(0.5)).toEqual([])
    expect(effects.has('bind')).toBe(true)
    expect(effects.get('bind')!.remaining).toBeCloseTo(1.5)

    expect(effects.tick(2)).toEqual(['bind'])
    expect(effects.has('bind')).toBe(false)
    expect(effects.size).toBe(0)
    expect(effects.movementScale).toBe(1)
  })

  it('removes an effect immediately', () => {
    const effects = new StatusEffects()
    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 1 })

    expect(effects.remove('bind')).toBe(true)
    expect(effects.remove('bind')).toBe(false)
    expect(effects.immobilized).toBe(false)
    expect(effects.size).toBe(0)
  })

  it('keeps a capability without active() active until removed', () => {
    const effects = new StatusEffects()
    effects.apply(
      'permanent',
      {
        create: () => ({}),
        apply: () => {},
        tick: vi.fn(),
        movementScale: () => 0.5,
      },
      {},
    )

    expect(effects.tick(100)).toEqual([])
    expect(effects.has('permanent')).toBe(true)
  })

  it('clears every effect', () => {
    const effects = new StatusEffects()
    effects.apply('bind', bindStatus, BIND_CONFIG, { buildup: 0.5 })

    effects.clear()

    expect(effects.size).toBe(0)
    expect(effects.movementScale).toBe(1)
  })
})
