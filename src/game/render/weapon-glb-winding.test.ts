import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import type { Glb, GlbJson } from './weapon-test-types.ts'

const SLUGS = ['assault-rifle', 'heavy-assault-rifle', 'burst-rifle']

function readGlb(path: string): Glb {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  const json: GlbJson = JSON.parse(
    buffer.subarray(20, 20 + jsonLength).toString('utf8'),
  )
  const bin = buffer.subarray(20 + jsonLength + 8)
  return { json, bin }
}

function readAccessor({ json, bin }: Glb, index: number) {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const start = view.byteOffset ?? 0
  const slice = bin.subarray(start, start + view.byteLength)
  const Type =
    accessor.componentType === 5126
      ? Float32Array
      : accessor.componentType === 5123
        ? Uint16Array
        : Uint32Array
  return new Type(
    slice.buffer.slice(
      slice.byteOffset,
      slice.byteOffset + slice.byteLength,
    ) as ArrayBuffer,
  )
}

/**
 * glTF meshes are rendered with back-face culling: every triangle must be
 * counter-clockwise seen from outside, so the geometric normal of its winding
 * has to point along the stored vertex normals.
 */
describe.each(SLUGS)('weapon glb winding: %s', (slug) => {
  it('winds every triangle counter-clockwise from outside', () => {
    const glb = readGlb(`public/assets/models/weapons/${slug}.glb`)
    let triangleCount = 0
    for (const mesh of glb.json.meshes) {
      for (const primitive of mesh.primitives) {
        const positions = readAccessor(glb, primitive.attributes.POSITION)
        const normals = readAccessor(glb, primitive.attributes.NORMAL)
        const indices = readAccessor(glb, primitive.indices!)
        for (let i = 0; i < indices.length; i += 3) {
          const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]]
          const ab = [
            positions[b * 3] - positions[a * 3],
            positions[b * 3 + 1] - positions[a * 3 + 1],
            positions[b * 3 + 2] - positions[a * 3 + 2],
          ]
          const ac = [
            positions[c * 3] - positions[a * 3],
            positions[c * 3 + 1] - positions[a * 3 + 1],
            positions[c * 3 + 2] - positions[a * 3 + 2],
          ]
          const geometric = [
            ab[1] * ac[2] - ab[2] * ac[1],
            ab[2] * ac[0] - ab[0] * ac[2],
            ab[0] * ac[1] - ab[1] * ac[0],
          ]
          const dot =
            geometric[0] * normals[a * 3] +
            geometric[1] * normals[a * 3 + 1] +
            geometric[2] * normals[a * 3 + 2]
          expect(dot).toBeGreaterThan(0)
          triangleCount += 1
        }
      }
    }
    expect(triangleCount).toBeGreaterThan(0)
  })
})
