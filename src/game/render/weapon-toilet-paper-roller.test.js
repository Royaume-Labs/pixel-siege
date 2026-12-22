import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.js'

const SLUG = 'toilet-paper-roller'
const GLB_PATH = `public/assets/models/weapons/${SLUG}.glb`
const SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const RIGGED_SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}-rigged.bbmodel`
const PREVIEW_PATH = `public/assets/models/weapons/previews/${SLUG}.png`
const TEXTURE_DIR = `public/assets/textures/weapons/${SLUG}`

function readGlbJson(path) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
}

describe('toilet paper roller weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_TOILET_PAPER_ROLLER).toBe(
      'WEAPON_TOILET_PAPER_ROLLER',
    )
    expect(ASSET_IDS.WEAPON_REMOTE_EXPLOSIVE).not.toBe(
      ASSET_IDS.WEAPON_TOILET_PAPER_ROLLER,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(98)
    const names = source.elements.map((cube) => cube.name)
    for (const part of [
      'grip_body_core',
      'trigger_blade',
      'chassis_body_x',
      'foregrip_rib_2',
      'fork_arm_l_y',
      'axle_nut_r',
      'motor_body_core',
      'motor_fin_3',
      'gearbox_plate',
      'sight_front',
      'battery_pack_x',
      'pump_handle_core',
      'pump_knob',
      'roll_mid_y',
      'roll_top',
      'roll_core_l',
      'roll_label',
      'drum_body_x',
      'strip_feed',
      'chute_wall_l',
      'chute_lip_r',
      'tear_tooth_2',
    ]) {
      expect(names).toContain(part)
    }
    const clips = source.animations.map((animation) => animation.name)
    expect(clips).toHaveLength(12)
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
    const groupNames = new Set(model.groups.map((group) => group.name))
    for (const name of ['hand_right', 'hand_left', `${SLUG}-weapon`]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(model.animations.map((animation) => animation.name)).toHaveLength(24)
  })

  it('embeds the weapon tree, 24 character-rig clips and the material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node) => node.name)
    for (const part of [
      'grip',
      'trigger_guard',
      'trigger',
      'handguard',
      'fuze',
      'charging_handle',
      'magazine',
      'winding_drum',
      'roller',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m) => m.name).sort()).toEqual([
      'brass',
      'cardboard',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'paper',
      'polymer',
      'rubber',
    ])
    expect(json.animations.map((a) => a.name)).toHaveLength(24)
  })
})
