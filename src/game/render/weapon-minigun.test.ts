import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'minigun'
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

describe('minigun weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_MINIGUN).toBe('WEAPON_MINIGUN')
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_MINIGUN]).toBe(
      'models/weapons/minigun.glb',
    )
    expect(ASSET_IDS.WEAPON_ENERGY_WEAPON).not.toBe(ASSET_IDS.WEAPON_MINIGUN)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(164)
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_motor_1',
      'receiver_status_light',
      'barrel_1',
      'barrel_6',
      'barrel_tip_1',
      'rotor_plate_front',
      'rotor_index_mark',
      'barrel_clamp_top_1',
      'handguard_top',
      'handguard_panel_left',
      'sight_rear_ring_top',
      'sight_front_post',
      'carry_handle_grip',
      'feed_cover_body',
      'grip_bar',
      'grip_post_left',
      'trigger_blade',
      'trigger_guard_front',
      'bolt_body',
      'charging_handle_knob',
      'ammo_box_body',
      'ammo_box_latch',
      'belt_feed_chute_1',
      'belt_round_1',
      'muzzle_ring_top',
      'muzzle_prong_1',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    const clips = source.animations.map((animation: { name: any }) => animation.name)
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
      'barrel',
      'sight_rear',
      'sight_front',
      'handguard',
      'grip',
      'trigger_guard',
      'trigger',
      'bolt',
      'charging_handle',
      'magazine',
      'muzzle',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'brass',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const names24 = json.animations.map((a: { name: any }) => a.name)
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
      expect(names24).toContain(`fp_${state}`)
      expect(names24).toContain(`tp_${state}`)
    }
    for (const clip of ['fp_reload', 'tp_reload']) {
      const reload = json.animations.find((a: { name: string }) => a.name === clip)
      const targets = reload.channels.map(
        (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
      )
      for (const node of [
        'hand_left',
        'hand_right',
        `${SLUG}_magazine`,
        `${SLUG}_bolt`,
        `${SLUG}_charging_handle`,
        `${SLUG}_trigger`,
      ]) {
        expect(targets).toContain(node)
      }
    }
    for (const clip of ['fp_fire', 'tp_fire']) {
      const fire = json.animations.find((a: { name: string }) => a.name === clip)
      const targets = fire.channels.map(
        (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
      )
      for (const node of [
        'hand_right',
        `${SLUG}_barrel`,
        `${SLUG}_bolt`,
        `${SLUG}_charging_handle`,
        `${SLUG}_trigger`,
      ]) {
        expect(targets).toContain(node)
      }
    }
  })
})
