import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { compactGeometry } from './compact-geometry.ts'

describe('compactGeometry', () => {
  it('shrinks the vertex data without moving what it draws', () => {
    const original = new THREE.BoxGeometry(2, 3, 4)
    const packed = compactGeometry(original.clone())

    expect(packed.index!.array).toBeInstanceOf(Uint16Array)
    expect(packed.attributes.normal.array).toBeInstanceOf(Int8Array)
    expect(packed.attributes.uv.array).toBeInstanceOf(Uint16Array)
    for (const name of ['position', 'normal', 'uv']) {
      const before = original.attributes[name]
      const after = packed.attributes[name]
      for (let i = 0; i < before.count; i++) {
        expect(after.getX(i)).toBeCloseTo(before.getX(i), 4)
        expect(after.getY(i)).toBeCloseTo(before.getY(i), 4)
      }
    }
  })

  it('keeps the coordinates of a repeated texture as they are', () => {
    const geometry = new THREE.PlaneGeometry()
    geometry.attributes.uv.setX(0, 4)
    expect(compactGeometry(geometry).attributes.uv.array).toBeInstanceOf(
      Float32Array,
    )
  })
})
