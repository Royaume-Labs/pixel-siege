import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'fly-swatter'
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

describe('fly swatter weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_FLY_SWATTER).toBe('WEAPON_FLY_SWATTER')
    expect(ASSET_IDS.WEAPON_KNIFE).not.toBe(ASSET_IDS.WEAPON_FLY_SWATTER)
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_FLY_SWATTER]).toBe(
      'models/weapons/fly-swatter.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(54)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(6)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'grip_core',
      'grip_palm_swell',
      'grip_rib_1',
      'handguard_ferrule',
      'handguard_socket',
      'butt_cap_plate',
      'butt_hang_loop_tip',
      'lock_collar_sleeve',
      'lock_thumb_latch',
      'shaft_mid',
      'shaft_tip',
      'head_rim_top',
      'head_spine_v',
      'head_mesh_v_l',
      'head_hub',
      'head_accent_strip_top',
    ]) {
      expect(names).toContain(part)
    }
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
    const preview = readFileSync(PREVIEW_PATH)
    expect(preview.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect(preview.readUInt32BE(16)).toBe(256)
    expect(preview.readUInt32BE(20)).toBe(256)
  })

  it('swings the whole swatter in the fire clip and racks the lock collar', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      12,
    )
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const fire = source.animations.find(
      (animation: { name: string }) => animation.name === 'fire',
    )
    const root = fire.animators[groups.get(SLUG).uuid]
    const swing = root.keyframes.filter(
      (keyframe: { channel: string }) => keyframe.channel === 'rotation',
    )
    const pitch = swing.map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x))
    const yaw = swing.map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y))
    expect(swing.length).toBeGreaterThanOrEqual(4)
    expect(Math.min(...pitch)).toBeLessThanOrEqual(-30)
    expect(Math.max(...yaw)).toBeGreaterThanOrEqual(70)
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const collar = reload.animators[groups.get('charging_handle').uuid]
    expect(
      collar.keyframes.some(
        (keyframe: { channel: string; data_points: { z: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].z) >= 0.55,
      ),
    ).toBe(true)
  })

  it('pulls the butt cap out and reseats it on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const buttCap = reload.animators[groups.get('magazine').uuid]
    expect(
      buttCap.keyframes.some(
        (keyframe: { channel: string; data_points: { y: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].y) <= -1.7,
      ),
    ).toBe(true)
  })

  it('ships the rigged Blockbench project of the character-rigged weapon', () => {
    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const model = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    const groupNames = new Set(model.groups.map((group: { name: any }) => group.name))
    for (const name of ['hand_right', 'hand_left', `${SLUG}-weapon`]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(model.animations.map((animation: { name: any }) => animation.name)).toHaveLength(24)
  })

  it('embeds the weapon tree, 24 character-rig clips and part tracks', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of [
      'grip',
      'handguard',
      'magazine',
      'charging_handle',
      'head',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'accent',
      'fabric_olive',
      'glove_dark',
      'metal',
      'polymer',
      'rubber',
      'steel',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      'hand_left',
      `${SLUG}_magazine`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
  })
})
