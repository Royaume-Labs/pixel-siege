import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  CHARACTER_REQUIRED_BONES,
  CHARACTER_RIG_VERSION,
} from './character-rig.ts'

function readGlbJson(fileName: string) {
  const path = fileURLToPath(
    new URL(
      `../../../public/assets/models/character/${fileName}`,
      import.meta.url,
    ),
  )
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.slice(20, 20 + jsonLength).toString('utf8'))
}

describe('character-base.glb rig version', () => {
  it('exposes the frozen skeleton version in asset.extras.rigVersion', () => {
    const gltf = readGlbJson('character-base.glb')

    expect(gltf.asset.extras?.rigVersion).toBe(CHARACTER_RIG_VERSION)
    expect(gltf.scenes[0].extras?.rigVersion).toBe(CHARACTER_RIG_VERSION)
  })

  it('keeps the bones the runtime requires on the same version', () => {
    const gltf = readGlbJson('character-base.glb')
    const names = new Set(gltf.nodes.map((node: { name: string }) => node.name))

    for (const bone of CHARACTER_REQUIRED_BONES) {
      expect(names.has(bone), bone).toBe(true)
    }
    for (const attachment of [
      'weapon_grip_left',
      'weapon_grip_right',
      'weapon_trigger_right',
    ]) {
      expect(names.has(attachment), attachment).toBe(true)
    }
  })
})
