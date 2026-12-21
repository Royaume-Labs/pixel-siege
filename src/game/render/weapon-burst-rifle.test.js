import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.js'

const SLUG = 'burst-rifle'
const GLB_PATH = `public/assets/models/weapons/${SLUG}.glb`
const SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const PREVIEW_PATH = `public/assets/models/weapons/previews/${SLUG}.png`
const TEXTURE_DIR = `public/assets/textures/weapons/${SLUG}`

function readGlbJson(path) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
}

describe('burst rifle weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_BURST_RIFLE).toBe('WEAPON_BURST_RIFLE')
    expect(ASSET_IDS.WEAPON_ASSAULT_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_BURST_RIFLE,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(110)
    expect(source.animations.length).toBe(24)
    const names = source.elements.map((cube) => cube.name)
    for (const part of [
      'burst_counter_base',
      'burst_counter_face',
      'burst_led_1',
      'burst_led_2',
      'burst_led_3',
      'burst_selector_detent_1',
      'burst_selector_detent_2',
      'burst_selector_detent_3',
      'stock_spine_top',
      'stock_spine_lower',
      'muzzle_port_top_3',
    ]) {
      expect(names).toContain(part)
    }
    for (const removed of [
      'bipod_hinge',
      'bipod_leg_left',
      'carry_handle_bar',
    ]) {
      expect(names).not.toContain(removed)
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

  it('ships one glb with the root node, part pivots and material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.version).toBe('2.0')
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node) => node.name)
    for (const part of [
      'receiver',
      'top_rail',
      'handguard',
      'foregrip',
      'barrel',
      'sight_rear',
      'sight_front',
      'muzzle',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'magazine',
      'bolt',
      'charging_handle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m) => m.name).sort()).toEqual([
      'emissive',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.meshes).toHaveLength(15)
    expect(json.images).toHaveLength(1)
    expect(json.samplers[0].magFilter).toBe(9728)
  })

  it('exposes the character-base proxy skeleton so clips drive the character rig', () => {
    const json = readGlbJson(GLB_PATH)
    const names = json.nodes.map((node) => node.name)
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
    expect(names).toContain(`${SLUG}_rig`)
    expect(names.filter((name) => name === 'hand_right')).toHaveLength(1)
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
      SLUG,
    ]) {
      expect(targets).toContain(node)
    }
  })
})
