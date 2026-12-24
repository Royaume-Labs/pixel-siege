import { describe, expect, it } from 'vitest'
import { PlaceholderView } from './placeholder-view.ts'

describe('PlaceholderView', () => {
  it('shows each orb and removes what is gone', () => {
    const view = new PlaceholderView()
    view.update({ orbs: [{ x: 0, y: 1, z: 0 }] })
    expect(view.group.children).toHaveLength(1)
    view.update({ orbs: [] })
    expect(view.group.children).toHaveLength(0)
  })
})
