import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'baseball-bat'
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

describe('baseball bat weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_BASEBALL_BAT).toBe('WEAPON_BASEBALL_BAT')
    expect(ASSET_IDS.WEAPON_KNIFE).not.toBe(ASSET_IDS.WEAPON_BASEBALL_BAT)
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_BASEBALL_BAT]).toBe(
      'models/weapons/baseball-bat.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(84)
    expect(source.groups.map((group: { name: any }) => group.name)).toEqual([
      SLUG,
      'barrel',
      'handguard',
      'grip',
      'magazine',
      'charging_handle',
    ])
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'barrel_mid_core',
      'barrel_end_core',
      'brand_ring_core',
      'brand_plate',
      'pine_tar_band_core',
      'handguard_rib_top',
      'grip_tape_upper',
      'grip_core_upper',
      'knob_flare_core',
      'knob_plug',
      'weight_top',
      'weight_corner_top_right',
      'weight_band_top',
    ]) {
      expect(names).toContain(part)
    }
    expect(names).not.toContain('casing_shell')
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

  it('swings the whole bat through the fire clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const root = partKeyframes(source, 'fire', SLUG).filter(
      (keyframe: { channel: string }) => keyframe.channel === 'rotation',
    )
    const pitch = root.map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x))
    const yaw = root.map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y))
    const roll = root.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    expect(root.length).toBeGreaterThanOrEqual(4)
    expect(Math.min(...pitch)).toBeLessThanOrEqual(-30)
    expect(Math.min(...yaw)).toBeLessThanOrEqual(-60)
    expect(Math.max(...yaw)).toBeGreaterThanOrEqual(40)
    expect(Math.min(...roll)).toBeLessThanOrEqual(-40)
    const first = root.find((keyframe: { time: number }) => keyframe.time === 0)
    expect(Number(first.data_points[0].x)).toBe(0)
  })

  it('pulls the end plug out and slides the batting weight on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const plug = partKeyframes(source, 'reload', 'magazine')
    const plugRotations = plug.filter(
      (keyframe: { channel: string }) => keyframe.channel === 'rotation',
    )
    expect(
      Math.max(
        ...plugRotations.map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x)),
      ),
    ).toBeCloseTo(28, 5)
    const weight = partKeyframes(source, 'reload', 'charging_handle')
    expect(
      Math.max(...weight.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))),
    ).toBeCloseTo(0.55, 5)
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
      'barrel',
      'handguard',
      'grip',
      'magazine',
      'charging_handle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(names).not.toContain(`${SLUG}_ejected_casing`)
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'brass',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'rubber',
      'wood',
      'wood-dark',
      'wood-tar',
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
