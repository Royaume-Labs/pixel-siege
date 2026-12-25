import { describe, expect, it } from 'vitest'
import {
  BUILTIN_TRIGGERS,
  automaticTrigger,
  burstTrigger,
  tapTrigger,
  chargeTrigger,
  knifeTrigger,
} from './triggers.ts'
import type { TriggerInput, TriggerState } from '../types.ts'

describe('trigger capabilities', () => {
  it('registers the built-in triggers by id', () => {
    expect(BUILTIN_TRIGGERS).toEqual({
      tap: tapTrigger,
      charge: chargeTrigger,
      automatic: automaticTrigger,
      burst: burstTrigger,
      knife: knifeTrigger,
    })
  })

  it('fires a tap trigger only on the press edge', () => {
    const state = {}

    expect(tapTrigger.fire(state, { pressed: true, held: true, dt: 0.1 })).toBe(
      1,
    )
    expect(
      tapTrigger.fire(state, { pressed: false, held: true, dt: 0.1 }),
    ).toBe(0)
    expect(
      tapTrigger.fire(state, { pressed: false, held: false, dt: 0.1 }),
    ).toBe(0)
  })

  it('fires an automatic trigger while held', () => {
    const state = {}

    expect(
      automaticTrigger.fire(state, { pressed: true, held: true, dt: 0.1 }),
    ).toBe(1)
    expect(
      automaticTrigger.fire(state, { pressed: false, held: true, dt: 0.1 }),
    ).toBe(1)
    expect(
      automaticTrigger.fire(state, { pressed: false, held: false, dt: 0.1 }),
    ).toBe(0)
  })

  it('spaces a burst by its interval after a single press', () => {
    const state = {}
    const config = { count: 3, interval: 0.08 }
    const shots: number[] = []
    const frame = (input: { pressed: boolean; held: boolean; dt: number }) => {
      const requested = burstTrigger.fire(state, input, config)
      shots.push(requested)
      return requested
    }

    // Press frame fires the first shot immediately.
    expect(frame({ pressed: true, held: false, dt: 0 })).toBe(1)
    // Holding does not fire before the interval elapses.
    expect(frame({ pressed: false, held: false, dt: 0.04 })).toBe(0)
    expect(frame({ pressed: false, held: false, dt: 0.03 })).toBe(0)
    expect(frame({ pressed: false, held: false, dt: 0.02 })).toBe(1)
    expect(frame({ pressed: false, held: false, dt: 0.04 })).toBe(0)
    expect(frame({ pressed: false, held: false, dt: 0.05 })).toBe(1)
    expect(frame({ pressed: false, held: false, dt: 0.2 })).toBe(0)

    expect(shots.filter((value) => value === 1)).toHaveLength(3)
  })

  it('uses the default burst configuration and re-arms after the burst ends', () => {
    const state = {}
    expect(burstTrigger.fire(state, { pressed: true, held: true, dt: 0 })).toBe(
      1,
    )
    expect(
      burstTrigger.fire(state, { pressed: true, held: true, dt: 0.01 }),
    ).toBe(0)
    expect(
      burstTrigger.fire(state, { pressed: true, held: true, dt: 0.08 }),
    ).toBe(1)
    expect(
      burstTrigger.fire(state, { pressed: true, held: true, dt: 0.08 }),
    ).toBe(1)
    // A new press starts a fresh burst.
    expect(
      burstTrigger.fire(state, { pressed: true, held: false, dt: 0.5 }),
    ).toBe(1)
  })

  it('keeps its state per instance', () => {
    const first: TriggerState = {}
    const second = {}

    burstTrigger.fire(first, { pressed: true, held: false, dt: 0 })
    expect(first.remaining).toBe(2)
    expect(second).toEqual({})
  })
})

describe('chargeTrigger', () => {
  const step = (state: TriggerState, input: TriggerInput) =>
    chargeTrigger.fire(state, { dt: 0.6, ...input })

  it('throws on release, further the longer the hold', () => {
    const state: { power?: number } = {}
    expect(step(state, { pressed: true, held: true })).toBe(0)
    expect(step(state, {})).toBe(1)
    const short = state.power!
    step(state, { pressed: true, held: true })
    step(state, { held: true })
    expect(step(state, {})).toBe(1)
    expect(state.power).toBeGreaterThan(short)
    expect(state.power).toBe(1)
  })

  it('lobs short on the second button', () => {
    const state: { power?: number } = {}
    expect(step(state, { altPressed: true })).toBe(1)
    expect(state.power).toBeLessThan(0.3)
    expect(step(state, {})).toBe(0)
  })
})

describe('knifeTrigger', () => {
  const run = (state: TriggerState, input: TriggerInput, frames: number) =>
    Array.from({ length: frames }, (_, frame) =>
      knifeTrigger.fire(state, {
        dt: 0.05,
        ...input,
        pressed: frame === 0 && input.pressed,
        altPressed: frame === 0 && input.altPressed,
      }),
    ).reduce<number>((sum, hits) => sum + hits, 0)

  it('stabs three times on one click', () => {
    const state: TriggerState = {}
    expect(run(state, { pressed: true }, 30)).toBe(3)
    expect(state.attack).toBe('stab')
  })

  it('slashes four times on the second button, then rests', () => {
    const state: TriggerState = {}
    expect(run(state, { altPressed: true }, 12)).toBe(4)
    expect(run(state, { altPressed: true }, 12)).toBe(0)
    expect(run(state, {}, 24)).toBe(0)
    expect(run(state, { altPressed: true }, 12)).toBe(4)
  })
})
