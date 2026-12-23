import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'assault-rifle'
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

function partKeyframes(source: { groups: any[]; animations: any[] }, clipName: string, groupName: string) {
  const group = source.groups.find((entry: { name: any }) => entry.name === groupName)
  const clip = source.animations.find((entry: { name: any }) => entry.name === clipName)
  return clip.animators[group.uuid].keyframes
}

describe('assault rifle weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_ASSAULT_RIFLE).toBe('WEAPON_ASSAULT_RIFLE')
    expect(ASSET_IDS.WEAPON_HEAVY_ASSAULT_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_ASSAULT_RIFLE,
    )
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_ASSAULT_RIFLE]).toBe(
      'models/weapons/assault-rifle.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(89)
    expect(source.groups).toHaveLength(17)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_upper',
      'receiver_lower',
      'receiver_port_recess',
      'handguard_body',
      'foregrip_mount',
      'top_rail_base',
      'sight_rear_aperture',
      'barrel_main',
      'muzzle_prong_top',
      'sight_front_post',
      'stock_body',
      'stock_cheek_rest',
      'grip_mid',
      'trigger_blade',
      'trigger_guard_bottom',
      'mag_top',
      'mag_baseplate',
      'charging_handle_bar',
      'bolt_carrier',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    expect(source.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      12,
    )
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

  it('pulls the trigger and racks the bolt on the fire clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const trigger = partKeyframes(source, 'fire', 'trigger')
    expect(
      Math.min(...trigger.map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x))),
    ).toBeCloseTo(-15, 5)
    const bolt = partKeyframes(source, 'fire', 'bolt')
    expect(
      Math.max(...bolt.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))),
    ).toBeCloseTo(0.72, 5)
    const root = partKeyframes(source, 'fire', SLUG).filter(
      (keyframe: { channel: string }) => keyframe.channel === 'position',
    )
    expect(
      Math.max(...root.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))),
    ).toBeGreaterThanOrEqual(1.1)
  })

  it('drops the magazine and cycles the charging handle and bolt on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const magazine = partKeyframes(source, 'reload', 'magazine')
    expect(
      Math.min(
        ...magazine.map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y)),
      ),
    ).toBeLessThanOrEqual(-2.6)
    const charging = partKeyframes(source, 'reload', 'charging_handle')
    expect(
      Math.max(
        ...charging.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z)),
      ),
    ).toBeCloseTo(0.95, 5)
    const bolt = partKeyframes(source, 'reload', 'bolt')
    expect(
      Math.max(...bolt.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))),
    ).toBeCloseTo(0.88, 5)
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
      'receiver',
      'handguard',
      'foregrip',
      'top_rail',
      'sight_rear',
      'barrel',
      'muzzle',
      'sight_front',
      'stock',
      'grip',
      'trigger',
      'trigger_guard',
      'magazine',
      'charging_handle',
      'bolt',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      'hand_left',
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
  })
})
