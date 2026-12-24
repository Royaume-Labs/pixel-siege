import { describe, expect, it } from 'vitest'
import { PlaceholderView } from './placeholder-view.ts'

const empty = { orbs: [], pickups: [], chests: [] }

describe('PlaceholderView', () => {
  it('shows each object and removes what is gone', () => {
    const view = new PlaceholderView(() => 2)
    view.update({
      orbs: [{ x: 0, y: 1, z: 0 }],
      pickups: [{ id: 1, kind: 'ammo', x: 0, y: 1, z: 0 }],
      chests: [{ id: 2, x: 0, z: 0, container: { state: 'closed' } }],
    })
    expect(view.group.children).toHaveLength(3)
    expect(view.group.children[2].position.y).toBe(2.4)
    view.update(empty)
    expect(view.group.children).toHaveLength(0)
  })
})
