import { describe, expect, it } from 'vitest'
import {
  BUILTIN_TRIGGERS,
  automaticTrigger,
  tapTrigger,
  knifeTrigger,
} from './triggers.ts'
import type { TriggerInput, TriggerState } from '../types.ts'

describe('trigger capabilities', () => {
  it('registers the built-in triggers by id', () => {
    expect(BUILTIN_TRIGGERS).toEqual({
      tap: tapTrigger,
      automatic: automaticTrigger,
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
