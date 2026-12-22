import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.js'

const SLUG = 'high-capacity-machine-gun'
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

describe('high-capacity machine gun weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_HIGH_CAPACITY_MACHINE_GUN).toBe(
      'WEAPON_HIGH_CAPACITY_MACHINE_GUN',
    )
    expect(ASSET_IDS.WEAPON_COMPACT_MACHINE_GUN).not.toBe(
      ASSET_IDS.WEAPON_HIGH_CAPACITY_MACHINE_GUN,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(135)
    expect(source.groups.map((group) => group.name)).toHaveLength(18)
    const clips = source.animations.map((animation) => animation.name)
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
    const names = source.elements.map((cube) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_panel_left',
      'top_cover',
      'top_cover_hinge',
      'mag_well',
      'carry_bar',
      'carry_grip',
      'bipod_mount',
      'bipod_leg_left',
      'bipod_leg_right',
      'bipod_foot_left',
      'bipod_foot_right',
      'heat_shield_top',
      'drum_feed_tower',
      'drum_body',
      'drum_top_cap',
      'drum_bottom_cap',
      'drum_front_cap',
      'drum_rear_cap',
      'drum_plate_left',
      'drum_plate_right',
      'drum_hub_left',
      'drum_hub_right',
      'drum_round_window_left',
      'drum_latch',
      'drum_spine',
      'selector_dot_fire',
      'sight_front_tip',
      'charging_handle_knob',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    for (const absent of [
      'suppressor',
      'scope_lens',
      'burst_selector',
      'bipod_deployed_foot',
    ]) {
      expect(names).not.toContain(absent)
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

  it('ships the rigged Blockbench project of the character-rigged weapon', () => {
    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const model = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    const groupNames = new Set(model.groups.map((group) => group.name))
    for (const name of [
      'hand_right',
      'hand_left',
      'arm_lower_left',
      'f_index_1_right',
      `${SLUG}-weapon`,
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
      `${SLUG}_ejected_casing`,
      `${SLUG}_bipod`,
    ]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(model.animations.map((animation) => animation.name)).toHaveLength(24)
  })

  it('ships one glb with the root node, part pivots and material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.version).toBe('2.0')
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node) => node.name)
    for (const part of [
      'receiver',
      'top_rail',
      'sight_rear',
      'carry_handle',
      'handguard',
      'barrel',
      'sight_front',
      'muzzle',
      'bipod',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'magazine',
      'bolt',
      'charging_handle',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m) => m.name).sort()).toEqual([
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
    const clips = json.animations.map((a) => a.name)
    for (const state of states) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
    expect(clips).toHaveLength(24)
    const reload = json.animations.find((a) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel) => json.nodes[channel.target.node].name,
    )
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
  })
})
