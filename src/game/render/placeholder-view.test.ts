import { describe, expect, it } from 'vitest'
import { PlaceholderView } from './placeholder-view.ts'

const empty = { enemies: [], orbs: [], pickups: [], chests: [] }

describe('PlaceholderView', () => {
  it('shows each object and removes what is gone', () => {
    const view = new PlaceholderView(() => 2)
    view.update({
      enemies: [
        {
          id: 1000,
          alive: true,
          position: { x: 1, y: 0, z: 2 },
          yaw: 1,
          radius: 0.5,
          height: 2,
          definition: { col: 1, eye: 2 },
        },
      ],
      orbs: [{ x: 0, y: 1, z: 0 }],
      pickups: [{ id: 1, kind: 'ammo', x: 0, y: 1, z: 0 }],
      chests: [{ id: 2, x: 0, z: 0, container: { state: 'closed' } }],
    })
    expect(view.group.children).toHaveLength(4)
    expect(view.group.children[3].position.y).toBe(2.4)
    view.update(empty)
    expect(view.group.children).toHaveLength(0)
  })
})
