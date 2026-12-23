import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'heavy-assault-rifle'
const GLB_PATH = `public/assets/models/weapons/${SLUG}.glb`
const SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const RIGGED_SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}-rigged.bbmodel`
const PREVIEW_PATH = `public/assets/models/weapons/previews/${SLUG}.png`
const TEXTURE_DIR = `public/assets/textures/weapons/${SLUG}`

function readGlbJson(path: string) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
}

describe('heavy assault rifle weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_HEAVY_ASSAULT_RIFLE).toBe(
      'WEAPON_HEAVY_ASSAULT_RIFLE',
    )
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(104)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(18)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const clips = source.animations.map((animation: { name: any }) => animation.name)
    for (const state of [
      'idle',
      'run',
      'sprint',
      'crouch',
      'ads',
      'fire',
      'reload',
      'inspect',
      'equip',
      'unequip',
      'jump',
      'fall',
    ]) {
      expect(clips).toContain(state)
    }
    expect(clips).toHaveLength(12)
    expect(
      source.animations.find((animation: { name: string }) => animation.name === 'fall').loop,
    ).toBe('loop')
    for (const file of [
      `${SLUG}.png`,
      `${SLUG}-uncommon.png`,
      `${SLUG}-rare.png`,
      `${SLUG}-epic.png`,
      `${SLUG}-legendary.png`,
    ]) {
      const png = readFileSync(`${TEXTURE_DIR}/${file}`)
      expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
      expect(png.readUInt32BE(16)).toBe(128)
      expect(png.readUInt32BE(20)).toBe(128)
    }
  })

  it('ships one glb with the root node, part pivots and material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.version).toBe('2.0')
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of [
      'magazine',
      'bolt',
      'charging_handle',
      'trigger',
      'sight_rear',
      'muzzle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.asset.extras.weaponScale).toBe(0.05)
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.meshes).toHaveLength(19)
    expect(json.images).toHaveLength(3)
    expect(json.samplers[0].magFilter).toBe(9728)
  })

  it('exposes the character-base proxy skeleton so clips drive the character rig', () => {
    const json = readGlbJson(GLB_PATH)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const bone of [
      'root',
      'chest',
      'shoulder_right',
      'arm_upper_right',
      'arm_lower_right',
      'hand_right',
      'weapon_grip_right',
      'hand_left',
      'f_index_1_right',
      'thumb_3_left',
      'leg_upper_left',
    ]) {
      expect(names).toContain(bone)
    }
    expect(names.filter((name: string) => name === 'hand_right')).toHaveLength(1)
  })

  it('embeds first-person and third-person clips with arm and weapon tracks', () => {
    const json = readGlbJson(GLB_PATH)
    const states = [
      'idle',
      'run',
      'sprint',
      'crouch',
      'ads',
      'fire',
      'reload',
      'inspect',
      'equip',
      'unequip',
      'jump',
      'fall',
    ]
    const clips = json.animations.map((a: { name: any }) => a.name)
    for (const state of states) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
    expect(clips).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    // The receiver stays still: on the character rig the whole weapon follows
    // `hand_right`, so only the handled parts carry their own tracks.
    for (const node of [
      'hand_left',
      'arm_lower_left',
      `${SLUG}_magazine`,
      `${SLUG}_charging_handle`,
      `${SLUG}_bolt`,
      `${SLUG}_trigger`,
    ]) {
      expect(targets).toContain(node)
    }
    expect(targets).not.toContain(`${SLUG}_receiver`)
  })

  it('uses the weapon-only source with the ejected casing and rigged project', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const names = source.elements.map((cube: { name: any }) => cube.name)
    expect(names).toContain('casing_shell')
    expect(source.groups.map((group: { name: any }) => group.name)).toContain('ejected_casing')
    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const rigged = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    expect(rigged.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      24,
    )
    const preview = readFileSync(PREVIEW_PATH)
    expect(preview.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect(preview.readUInt32BE(16)).toBe(256)
    expect(preview.readUInt32BE(20)).toBe(256)
  })
})
