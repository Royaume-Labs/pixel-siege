import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { reachOffScreen } from './weapon-view.ts'

describe('reachOffScreen', () => {
  it('lengthens the sleeve past the shoulder, and only that end', () => {
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.3, 0.2).translate(0, -0.1, 0),
    )
    sleeve.name = 'arm_left_cubes'
    const arms = new THREE.Group().add(sleeve)

    reachOffScreen(arms, 'arm_left_cubes')
    reachOffScreen(arms, 'arm_left_cubes')

    const box = sleeve.geometry.boundingBox!
    expect(box.max.y).toBeCloseTo(0.55)
    expect(box.min.y).toBeCloseTo(-0.25)

    reachOffScreen(arms, 'arm_left_cubes', 0.05)
    expect(sleeve.geometry.boundingBox!.max.y).toBeCloseTo(0.05)
  })
})
