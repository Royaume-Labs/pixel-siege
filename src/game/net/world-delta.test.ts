import { describe, expect, it } from 'vitest'
import { applyDelta, diffState, emptyState } from './world-delta.ts'

const state = {
  ...emptyState(),
  enemies: { 1: { x: 0, hp: 10 }, 2: { x: 5, hp: 10 } },
  containers: { 7: { state: 'closed' } },
}

describe('world delta', () => {
  it('carries only what changed, and rebuilds the same state', () => {
    const next = {
      ...state,
      enemies: { 1: { x: 1, hp: 10 } },
      destroyed: { 'lamp-3': { cause: 'shot' } },
    }
    const delta = diffState(state, next)

    expect(delta).toEqual({
      enemies: { set: { 1: { x: 1 } }, remove: ['2'] },
      destroyed: { set: { 'lamp-3': { cause: 'shot' } }, remove: [] },
    })
    expect(applyDelta(state, delta)).toEqual(next)
  })

  it('is empty when nothing moved', () => {
    expect(diffState(state, state)).toEqual({})
  })
})
