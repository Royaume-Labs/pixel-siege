import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'

import { drawOnTop, reachOffScreen } from '@/game/render/weapon-view'

describe('reachOffScreen', () => {
  /** The bone of an arm, with a sleeve mesh under it. */
  function arm(sleeve: string) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2).translate(0, -0.1, 0))
    mesh.name = sleeve
    const bone = new THREE.Object3D()
    bone.name = 'arm_left'
    bone.add(mesh, new THREE.Object3D().add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))))

    return {
      mesh,
      arms: new THREE.Group().add(bone),
    }
  }

  it('lengthens the sleeve past the shoulder, and only that end', () => {
    const { mesh, arms } = arm('arm_left_cubes')

    reachOffScreen(arms, 'arm_left')
    reachOffScreen(arms, 'arm_left')

    const box = mesh.geometry.boundingBox!
    expect(box.max.y).toBeCloseTo(0.55)
    expect(box.min.y).toBeCloseTo(-0.25)

    reachOffScreen(arms, 'arm_left', 0.05)
    expect(mesh.geometry.boundingBox!.max.y).toBeCloseTo(0.05)
  })

  it('spares what hangs deeper than the bone', () => {
    const { arms } = arm('arm_left_cubes')
    const deeper = arms.getObjectByName('arm_left')!.children[1]!.children[0] as THREE.Mesh

    reachOffScreen(arms, 'arm_left')

    expect(deeper.geometry.boundingBox).toBeNull()
    expect(() => reachOffScreen(arms, 'arm_right')).not.toThrow()
  })
})

describe('drawOnTop', () => {
  it('squeezes the depth of what is held, then gives it back', () => {
    const mesh = new THREE.Mesh()
    drawOnTop(new THREE.Group().add(mesh))
    const depthRange = vi.fn()
    const renderer = {
      getContext: () => ({ depthRange }),
    }

    for (const draw of [mesh.onBeforeRender, mesh.onAfterRender]) {
      draw.call(mesh, ...([renderer] as unknown as Parameters<typeof draw>))
    }

    expect(depthRange.mock.calls).toEqual([
      [0, 0.05],
      [0, 1],
    ])
  })
})
