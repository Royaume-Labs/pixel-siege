import { describe, expect, it } from 'vitest'
import { glassPanes } from './glass-panes.ts'

const table = {
  'test/lamp': {
    bounds: [-0.5, 0, -2.5, 0.5, 6.75, 0.5],
    glass: [[-0.3, 6.25, -2.5, 0.3, 6.75, -1.5]],
  },
  'test/house': {
    bounds: [-2, 0, -2, 2, 4, 2],
    glass: [[-1, 1, -2.1, 1, 2, -1.9]],
  },
}

const lamp = {
  model: 'test/lamp',
  x: 10,
  y: 1,
  z: 20,
  yaw: 0,
  size: null,
  colliders: [{ structureId: 'lamp-1' }],
}

const rounded = (box: readonly number[]) => box.map((v) => +v.toFixed(2))

describe('glassPanes', () => {
  it('puts the glass of a model where the model stands', () => {
    const [pane] = glassPanes([lamp], [], table)

    expect(pane.structureId).toBe('lamp-1')
    expect(rounded(pane.box)).toEqual([9.7, 7.25, 17.5, 10.3, 7.75, 18.5])
  })

  it('turns the glass with the model', () => {
    const [pane] = glassPanes([{ ...lamp, yaw: Math.PI / 2 }], [], table)

    expect(rounded(pane.box)).toEqual([7.5, 7.25, 19.7, 8.5, 7.75, 20.3])
  })

  it('stretches the glass with a fitted model', () => {
    const house = { ...lamp, model: 'test/house', size: [8, 8, 8] as const }

    const [pane] = glassPanes([house], [], table)

    expect(rounded(pane.box)).toEqual([8, 3, 15.8, 12, 5, 16.2])
  })

  it('makes a pane of every window box of the layout', () => {
    const window = { kind: 'window', min: [0, 1, 0], max: [1, 2, 0.04] }
    const rail = { kind: 'rail', min: [0, 0, 0], max: [1, 1, 1] }

    expect(glassPanes([], [window, rail], table)).toEqual([
      { structureId: null, box: [0, 1, 0, 1, 2, 0.04] },
    ])
  })
})
