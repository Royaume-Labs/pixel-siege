import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { FlashPaints, HitReaction } from '@/game/render/hit-reaction'

function monster() {
  const material = new THREE.MeshStandardMaterial()
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material)
  return {
    body: new THREE.Group().add(mesh),
    mesh,
    material,
  }
}

describe('HitReaction', () => {
  it('flashes and squashes the body, then gives it back', () => {
    const { body, mesh, material } = monster()
    const reaction = new HitReaction(new FlashPaints())
    expect(reaction.update(0.05, body, 12)).toBe(12)
    expect(mesh.material).not.toBe(material)
    expect(body.scale.y).toBeLessThan(1)

    for (let i = 0; i < 4; i++) reaction.update(0.05, body, 0)

    expect(mesh.material).toBe(material)
    expect(body.scale.toArray()).toEqual([1, 1, 1])
  })

  it('gathers damage dealt every frame into spaced reactions', () => {
    const { body } = monster()
    const reaction = new HitReaction(new FlashPaints())
    const shown = Array.from({ length: 12 }, () => reaction.update(1 / 60, body, 1))
    expect(shown.filter(Boolean).length).toBeLessThan(3)
  })
})
