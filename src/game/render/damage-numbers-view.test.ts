import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { DamageNumbersView } from '@/game/render/damage-numbers-view'

describe('DamageNumbersView', () => {
  const painter = () => vi.fn(() => new THREE.Texture())

  it('shows a number that rises and fades away', () => {
    const view = new DamageNumbersView(painter())
    view.show(1, 2, 3, 24.4)
    const sprite = view.group.children[0]
    view.update(0.4)
    expect(sprite.position.y).toBeGreaterThan(2)
    expect(sprite.visible).toBe(true)
    view.update(1)
    expect(sprite.visible).toBe(false)
    view.dispose()
  })

  it('paints each value once and keeps a fixed pool', () => {
    const paint = painter()
    const view = new DamageNumbersView(paint)

    for (let hit = 0; hit < 100; hit++) view.show(0, 0, 0, 10)

    expect(paint).toHaveBeenCalledTimes(1)
    expect(view.group.children).toHaveLength(40)
    view.dispose()
  })
})
