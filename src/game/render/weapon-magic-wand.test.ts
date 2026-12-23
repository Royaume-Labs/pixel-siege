import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'magic-wand'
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

describe('magic wand weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_MAGIC_WAND).toBe('WEAPON_MAGIC_WAND')
    expect(ASSET_IDS.WEAPON_WATER_BALLOON_LAUNCHER).not.toBe(
      ASSET_IDS.WEAPON_MAGIC_WAND,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(87)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(8)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'grip_handle_core',
      'grip_wrap_band_1',
      'grip_pommel_gem',
      'grip_tassel_tip',
      'handguard_collar',
      'handguard_guard_left',
      'handguard_guard_gem',
      'mag_crystal_core',
      'mag_crystal_facet_left',
      'mag_crystal_cap_stud',
      'charge_ring_band',
      'charge_ring_rune_top',
      'charge_ring_knob_tip',
      'barrel_shaft_lower',
      'barrel_wrap_lower',
      'barrel_shard_top',
      'head_ferrule',
      'star_arm_top',
      'star_tip_left',
      'star_shoulder_tr',
      'muzzle_orb_core',
      'muzzle_orb_facet_top',
      'muzzle_spark_a',
    ]) {
      expect(names).toContain(part)
    }
    const clips = source.animations.map((animation: { name: any }) => animation.name)
    expect(clips).toHaveLength(12)
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const barrel = reload.animators[groups.get('barrel').uuid]
    expect(
      barrel.keyframes.some(
        (keyframe: { channel: string; data_points: { x: any }[] }) =>
          keyframe.channel === 'rotation' &&
          Number(keyframe.data_points[0].x) < -30,
      ),
    ).toBe(true)
    const fire = source.animations.find(
      (animation: { name: string }) => animation.name === 'fire',
    )
    const head = fire.animators[groups.get('head').uuid]
    expect(
      head.keyframes.some(
        (keyframe: { channel: string; data_points: { z: any }[] }) =>
          keyframe.channel === 'rotation' &&
          Number(keyframe.data_points[0].z) === 360,
      ),
    ).toBe(true)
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
      'barrel',
      'head',
      'muzzle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'accent',
      'brass',
      'crystal',
      'emissive',
      'emissive-cyan',
      'fabric_olive',
      'glove_dark',
      'gold',
      'leather',
      'metal',
      'wood',
      'wood-dark',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      'hand_left',
      `${SLUG}_barrel`,
      `${SLUG}_magazine`,
      `${SLUG}_head`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
    const fire = json.animations.find((a: { name: string }) => a.name === 'fp_fire')
    const fireTargets = fire.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      `${SLUG}_muzzle`,
      `${SLUG}_head`,
      `${SLUG}_magazine`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(fireTargets).toContain(node)
    }
  })
})
