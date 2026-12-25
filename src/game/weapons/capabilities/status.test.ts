import { describe, expect, it } from 'vitest'
import {
  BUILTIN_STATUSES,
  bindStatus,
  burnStatus,
  floatStatus,
  timedStatus,
} from './status.ts'

const CONFIG = Object.freeze({
  threshold: 1,
  buildup: 0.25,
  duration: 4,
  immobilizeDuration: 2,
})

describe('bind status capability', () => {
  it('is registered by id', () => {
    expect(BUILTIN_STATUSES).toEqual({
      bind: bindStatus,
      blind: timedStatus,
      shrink: timedStatus,
      slip: timedStatus,
      dance: timedStatus,
      float: floatStatus,
      burn: burnStatus,
    })
  })

  it('starts inactive and does not restrict movement', () => {
    const state = bindStatus.create(CONFIG)

    expect(state).toEqual({
      buildup: 0,
      remaining: 0,
      immobilized: false,
      strength: 0,
    })
    expect(bindStatus.movementScale(state, CONFIG)).toBe(1)
    expect(bindStatus.active(state, CONFIG)).toBe(false)
  })

  it('adds buildup per application and slows the target progressively', () => {
    const state = bindStatus.create(CONFIG)

    bindStatus.apply(state, CONFIG, { buildup: 0.25 })
    expect(state.buildup).toBe(0.25)
    expect(state.remaining).toBe(4)
    expect(bindStatus.movementScale(state, CONFIG)).toBeCloseTo(1 - 0.75 * 0.25)

    bindStatus.apply(state, CONFIG, { buildup: 0.25 })
    expect(state.buildup).toBe(0.5)
    expect(bindStatus.movementScale(state, CONFIG)).toBeCloseTo(1 - 0.75 * 0.5)
    expect(bindStatus.active(state, CONFIG)).toBe(true)
  })

  it('immobilizes the target once the threshold is reached', () => {
    const state = bindStatus.create(CONFIG)

    bindStatus.apply(state, CONFIG, { buildup: 0.6 })
    bindStatus.apply(state, CONFIG, { buildup: 0.6 })

    expect(state.buildup).toBe(1)
    expect(state.immobilized).toBe(true)
    // The active duration is never shortened by the immobilize duration.
    expect(state.remaining).toBe(4)
    expect(bindStatus.movementScale(state, CONFIG)).toBe(0)
  })

  it('uses the default buildup and clamps at the threshold', () => {
    const state = bindStatus.create(CONFIG)

    bindStatus.apply(state, CONFIG, {})
    expect(state.buildup).toBe(0.25)

    bindStatus.apply(state, CONFIG, { buildup: 99 })
    expect(state.buildup).toBe(1)
    expect(state.immobilized).toBe(true)
  })

  it('decays buildup and expires when the duration elapses', () => {
    const state = bindStatus.create(CONFIG)
    bindStatus.apply(state, CONFIG, { buildup: 0.5 })

    bindStatus.tick(state, CONFIG, 1)
    // Default decay rate is 0.1 per second.
    expect(state.buildup).toBeCloseTo(0.4)
    expect(state.remaining).toBeCloseTo(3)
    expect(bindStatus.active(state, CONFIG)).toBe(true)

    bindStatus.tick(state, CONFIG, 3)
    expect(state.buildup).toBe(0)
    expect(state.remaining).toBe(0)
    expect(state.immobilized).toBe(false)
    expect(bindStatus.movementScale(state, CONFIG)).toBe(1)
    expect(bindStatus.active(state, CONFIG)).toBe(false)
  })

  it('releases an immobilized target when the immobilize duration expires', () => {
    const state = bindStatus.create(CONFIG)
    bindStatus.apply(state, CONFIG, { buildup: 5 })
    expect(state.immobilized).toBe(true)

    bindStatus.tick(state, CONFIG, 2)

    expect(state.immobilized).toBe(false)
    expect(state.buildup).toBe(0)
    expect(state.remaining).toBe(0)
    expect(bindStatus.movementScale(state, CONFIG)).toBe(1)
  })

  it('lets an immobilized target escape through the escape rate', () => {
    const config = { ...CONFIG, escapeRate: 1 }
    const state = bindStatus.create(config)
    bindStatus.apply(state, config, { buildup: 1 })
    expect(state.immobilized).toBe(true)

    bindStatus.tick(state, config, 0.6)
    // 1 - 1 * 1 * 0.6 = 0.4, below half the threshold.
    expect(state.buildup).toBeCloseTo(0.4)
    expect(state.immobilized).toBe(false)
    expect(bindStatus.movementScale(state, config)).toBeCloseTo(1 - 0.75 * 0.4)
  })

  it('treats an inactive state as a no-op when ticked', () => {
    const state = bindStatus.create(CONFIG)
    const snapshot = { ...state }

    bindStatus.tick(state, CONFIG, 1)

    expect(state).toEqual(snapshot)
  })

  it('honours the configurable movement scale floor', () => {
    const config = { ...CONFIG, minMoveScale: 0.4 }
    const state = bindStatus.create(config)

    bindStatus.apply(state, config, { buildup: 1 })

    expect(bindStatus.movementScale(state, config)).toBe(0)
    state.immobilized = false
    expect(bindStatus.movementScale(state, config)).toBeCloseTo(0.4)
  })
})

describe('timed status capability', () => {
  it('lasts as long as its longest application', () => {
    const state = timedStatus.create({})
    timedStatus.apply(state, { duration: 6 }, {})
    timedStatus.apply(state, { duration: 2 }, {})
    timedStatus.tick(state, {}, 5)
    expect(timedStatus.active(state, {})).toBe(true)
    timedStatus.tick(state, {}, 5)
    expect(timedStatus.active(state, {})).toBe(false)
  })
})

describe('burn status capability', () => {
  it('bites twice a second until it goes out', () => {
    const me = { id: 'me' }
    const state = burnStatus.create({})
    burnStatus.apply(state, { duration: 1, damage: 4 }, { source: me })
    burnStatus.tick(state, {}, 3)

    expect(state.due).toBe(8)
    expect(state.source).toBe(me)
    expect(burnStatus.active(state, {})).toBe(true)
    state.due = 0
    expect(burnStatus.active(state, {})).toBe(false)
  })
})
