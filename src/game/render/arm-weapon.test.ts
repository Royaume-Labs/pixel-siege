import * as THREE from 'three'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// No image loader in Node: every skin file loads as a texture that remembers its
// file, unless the file is one nobody can fetch.
const images = vi.hoisted(() => ({ missing: new Set<string>() }))

vi.mock('three', async (original) => {
  const actual = await original<typeof import('three')>()
  return {
    ...actual,
    TextureLoader: class {
      loadAsync(url: string) {
        return images.missing.has(url)
          ? Promise.reject(new Error('offline'))
          : Promise.resolve(new actual.Texture(url))
      }
    },
  }
})

import { armAssetId, KINGDOM_ARMS } from '@/game/data/kingdom-arms'
import { COMMON_SKIN, skinFile, skinOf, skinsOf } from '@/game/data/skins'
import { createTestModelFactory } from '@/game/render/model-test-helper'
import { heldWeapon, wearSkin } from '@/game/render/arm-weapon'

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const PISTOL = 'pistol'
const SKINS = '/assets/textures/skins/'
const [PLAIN, FAILING] = skinsOf(PISTOL)
  .filter((skin) => !skin.glow && skin.id !== COMMON_SKIN)
  .map(({ id }) => id)
const SHINING = skinsOf(PISTOL).find((skin) => skin.glow)!.id

const file = (weapon: string, skin: string, kind = '') => skinFile(weapon, skin, kind as '')

/** The files the meshes of a model are painted with. */
const filesOf = (object: THREE.Object3D) => {
  const files: string[] = []
  object.traverse((node) => {
    const mesh = node as THREE.Mesh

    if (!mesh.isMesh) return

    for (const material of [mesh.material].flat()) files.push(String((material as THREE.MeshStandardMaterial).map?.source.data))
  })
  return files
}

describe('the skin of a weapon in hand', () => {
  it('lays the skin over every mesh, and the glow map when it has one', async () => {
    const { object } = await pipeline.modelFactory.create(armAssetId(PISTOL)!)
    expect(filesOf(object).join(' ')).not.toContain(SKINS)
    const before = filesOf(object).length

    for (const [id, glowing] of [
      [PLAIN!, false],
      [SHINING!, true],
    ] as const) {
      const worn = await wearSkin(object, PISTOL, skinOf(PISTOL, id)!)

      expect(worn).toHaveLength(before)

      for (const material of worn) {
        expect((material as THREE.MeshStandardMaterial).map!.source.data).toBe(file(PISTOL, id))
        expect((material as THREE.MeshStandardMaterial).emissiveMap!.source.data).toBe(glowing ? file(PISTOL, id, '-glow') : file(PISTOL, id))
      }
    }
  })

  it('is worn by the holder it was asked for', async () => {
    const held = await heldWeapon(PISTOL, pipeline.modelFactory, PLAIN)

    expect(held!.arm).toBe(KINGDOM_ARMS[PISTOL])
    expect(new Set(filesOf(held!.object))).toEqual(new Set([file(PISTOL, PLAIN!)]))
    held!.dispose()
  })

  it('keeps the base look with the common skin, an unknown skin or none', async () => {
    for (const skin of [undefined, COMMON_SKIN, 'no-such-skin']) {
      const held = await heldWeapon(PISTOL, pipeline.modelFactory, skin)

      expect(held!.arm).toBe(KINGDOM_ARMS[PISTOL])
      expect(filesOf(held!.object).join(' ')).not.toContain(SKINS)
      held!.dispose()
    }
  })

  it('falls back on the base look when the skin cannot load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    images.missing.add(file(PISTOL, FAILING!))

    const held = await heldWeapon(PISTOL, pipeline.modelFactory, FAILING)

    expect(filesOf(held!.object).join(' ')).not.toContain(SKINS)
    expect(warn).toHaveBeenCalled()
    held!.dispose()
    warn.mockRestore()
    images.missing.clear()
  })

  it('gives nothing for a weapon without a model', async () => {
    expect(await heldWeapon('fists', pipeline.modelFactory, PLAIN)).toBeNull()
  })
})
