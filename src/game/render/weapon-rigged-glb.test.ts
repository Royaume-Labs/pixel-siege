import { describe, expect, it } from 'vitest'
import { exportWeaponRiggedGlb } from '../../../tools/weapons/export-weapon-rigged-glb.ts'
import type { GlbJson } from './weapon-test-types.ts'

const SLUG = 'assault-rifle'
const SOURCE = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const MATERIALS = `tools/weapons/materials/${SLUG}.materials.json`

describe('weapon rigged glb', () => {
  const { glb } = exportWeaponRiggedGlb({
    source: SOURCE,
    materials: MATERIALS,
  })

  it('writes every buffer view inside the binary chunk, including the skin bind matrices', () => {
    const buffer = Buffer.from(glb)
    const jsonLength = buffer.readUInt32LE(12)
    const json: GlbJson = JSON.parse(
      buffer.subarray(20, 20 + jsonLength).toString('utf8'),
    )
    const binHeader = 20 + jsonLength
    const binLength = buffer.readUInt32LE(binHeader)
    const byteLength = json.buffers[0].byteLength

    expect(byteLength).toBe(binLength)
    for (const view of json.bufferViews) {
      expect((view.byteOffset ?? 0) + view.byteLength).toBeLessThanOrEqual(
        byteLength,
      )
    }
    const skin = json.skins[0]
    const accessor = json.accessors[skin.inverseBindMatrices!]
    const view = json.bufferViews[accessor.bufferView]
    expect((view.byteOffset ?? 0) + view.byteLength).toBeLessThanOrEqual(
      byteLength,
    )
  })
})
