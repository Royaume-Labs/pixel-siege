import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CHARACTER_EQUIPMENT } from '../data/character-equipment.ts'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'
import { CHARACTER_RIG_VERSION } from './character-rig.ts'

const CHARACTER_DIR = 'public/assets/models/character/'

function characterPath(relative: string) {
  return fileURLToPath(
    new URL(`../../../${CHARACTER_DIR}${relative}`, import.meta.url),
  )
}

function readGlbJson(fileName: string) {
  const buffer = readFileSync(characterPath(fileName))
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.slice(20, 20 + jsonLength).toString('utf8'))
}

function readPngSize(path: string) {
  const buffer = readFileSync(path)
  expect(buffer.subarray(1, 4).toString('ascii'), path).toBe('PNG')
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bitDepth: buffer[24],
    colorType: buffer[25],
    interlace: buffer[28],
  }
}

const baseGlb = readGlbJson('character-base.glb')
const baseNodeNames = new Set(
  baseGlb.nodes.map((node: { name: string }) => node.name),
)

describe('character equipment assets', () => {
  it('registers every equipment model in the asset registry', () => {
    for (const equipment of CHARACTER_EQUIPMENT) {
      const assetId = ASSET_IDS[equipment.assetId as keyof typeof ASSET_IDS]

      expect(assetId, equipment.id).toBeTypeOf('string')
      expect(ASSET_PATHS[assetId], equipment.id).toBe(equipment.model)
    }
  })

  for (const equipment of CHARACTER_EQUIPMENT) {
    describe(equipment.id, () => {
      const gltf = readGlbJson(`${equipment.id}.glb`)
      const sourcePath = characterPath(`sources/${equipment.id}.bbmodel`)
      const previewPath = characterPath(`previews/${equipment.id}.png`)
      const textureDir = fileURLToPath(
        new URL(
          `../../../public/assets/textures/character/${equipment.id}/`,
          import.meta.url,
        ),
      )

      it('exports the root, mount and mesh nodes expected by the loader', () => {
        const root = gltf.nodes[gltf.scenes[0].nodes[0]]

        expect(root.name).toBe(equipment.id)
        expect(gltf.scenes[0].extras?.attachPoint).toBe(equipment.attachPoint)
        expect(root.extras?.attachPoint).toBe(equipment.attachPoint)
        const mount = gltf.nodes.find(
          (node: { name: string }) => node.name === equipment.attachPoint,
        )
        expect(mount, 'mount node').toBeDefined()
        // Clothing and paired items hold one segment per rig target.
        const mesh = gltf.nodes.find(
          (node: { name: string }) =>
            node.name.startsWith(`${equipment.id}-`) &&
            node.name.endsWith('mesh'),
        )
        expect(mesh, 'mesh node').toBeDefined()
      })

      it('targets a mount bone of character-base.glb at the current rig version', () => {
        expect(baseNodeNames.has(equipment.attachPoint)).toBe(true)
        expect(gltf.asset.extras?.rigVersion).toBe(CHARACTER_RIG_VERSION)
        expect(gltf.scenes[0].extras?.rigVersion).toBe(CHARACTER_RIG_VERSION)
      })

      it('ships the female fit it declares', () => {
        if (!equipment.femaleModel) return
        const fit = readGlbJson(equipment.femaleModel.split('character/')[1])

        expect(
          fit.materials.map((item: { name: string }) => item.name),
        ).toEqual([...equipment.materials])
      })

      it('ships the bitmap of every texture variant', () => {
        for (const variant of equipment.variants) {
          for (const bitmap of Object.values(variant.textures)) {
            expect(existsSync(`${textureDir}${bitmap}`), bitmap).toBe(true)
          }
        }
      })

      it('embeds one nearest-filtered texture per declared material', () => {
        const materialNames = gltf.materials.map(
          (item: { name: string }) => item.name,
        )

        expect(materialNames).toEqual([...equipment.materials])
        expect(gltf.images).toHaveLength(equipment.materials.length)
        expect(gltf.textures).toHaveLength(equipment.materials.length)
        for (const sampler of gltf.samplers) {
          expect(sampler.magFilter).toBe(9728)
          expect(sampler.minFilter).toBe(9728)
          expect(sampler.wrapS).toBe(33071)
          expect(sampler.wrapT).toBe(33071)
        }
      })

      it('ships the Blockbench source, textures and preview', () => {
        expect(existsSync(sourcePath)).toBe(true)
        const source = JSON.parse(readFileSync(sourcePath, 'utf8'))
        expect(source.meta?.format_version).toBeTypeOf('string')
        expect(Array.isArray(source.elements)).toBe(true)
        expect(
          source.groups.map((group: { name: string }) => group.name),
        ).toContain(equipment.attachPoint)

        for (const material of equipment.materials) {
          const bitmap = `${material.replaceAll('_', '-')}.png`
          const png = readPngSize(`${textureDir}${bitmap}`)
          // Glass and emblem micro-materials are 8 px.
          expect([8, 32], bitmap).toContain(png.width)
          expect(png, bitmap).toEqual({
            width: png.width,
            height: png.width,
            bitDepth: 8,
            colorType: 6,
            interlace: 0,
          })
        }

        const preview = readPngSize(previewPath)
        expect(preview.width).toBe(256)
        expect(preview.height).toBe(256)
      })
    })
  }
})
