import { describe, expect, it } from 'vitest'
import { applyDelta, diffState, emptyState } from '@/game/net/world-delta'

const state = {
  ...emptyState(),
  enemies: {
    1: { x: 0, hp: 10 },
    2: { x: 5, hp: 10 },
  },
  chests: {
    7: { state: 'closed' },
  },
}

describe('world delta', () => {
  it('carries only what changed, and rebuilds the same state', () => {
    const next = {
      ...state,
      enemies: {
        1: { x: 1, hp: 10 },
      },
      pickups: {
        '3': { kind: 'ammo' },
      },
    }
    const delta = diffState(state, next)

    expect(delta).toEqual({
      enemies: {
        set: {
          1: { x: 1 },
        },
        remove: ['2'],
      },
      pickups: {
        set: {
          '3': { kind: 'ammo' },
        },
        remove: [],
      },
    })
    expect(applyDelta(state, delta)).toEqual(next)
  })

  it('is empty when nothing moved', () => {
    expect(diffState(state, state)).toEqual({})
  })
})
