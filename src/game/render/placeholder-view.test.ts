import { describe, expect, it } from 'vitest'
import { PlaceholderView } from './placeholder-view.ts'

const empty = { orbs: [], pickups: [], chests: [] }

const chest = (state: string) => ({
  id: 2,
  x: 0,
  z: 0,
  content: { type: 'ammo' },
  container: { state, definition: { slots: [{ x: 0, y: 0.45, z: 0 }] } },
})

describe('PlaceholderView', () => {
  it('shows each object and removes what is gone', () => {
    const view = new PlaceholderView(() => 2)
    view.update({
      orbs: [{ x: 0, y: 1, z: 0 }],
      pickups: [{ id: 1, kind: 'ammo', x: 0, y: 1, z: 0 }],
      chests: [chest('closed')],
    })
    expect(view.group.children).toHaveLength(3)
    expect(view.group.children[2].position.y).toBe(2.4)
    view.update({ ...empty, chests: [chest('open')] })
    // The content stands at its slot, above the open chest.
    expect(view.group.children).toHaveLength(2)
    expect(view.group.children[1].position.y).toBe(2.45)
    view.update(empty)
    expect(view.group.children).toHaveLength(0)
  })
})
