import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'propulsion-cannon'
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

describe('propulsion cannon weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_PROPULSION_CANNON).toBe('WEAPON_PROPULSION_CANNON')
    expect(ASSET_IDS.WEAPON_SHRINK_RAY_CANNON).not.toBe(
      ASSET_IDS.WEAPON_PROPULSION_CANNON,
    )
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_PROPULSION_CANNON]).toBe(
      'models/weapons/propulsion-cannon.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(116)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(15)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_gauge_body',
      'receiver_gauge_needle',
      'receiver_side_panel_left',
      'receiver_label_plate',
      'receiver_valve_wheel',
      'receiver_intake_slat_left_1',
      'barrel_main',
      'barrel_top_duct',
      'barrel_ring_mid_1',
      'barrel_side_pipe_left',
      'barrel_duct_cell',
      'handguard_body',
      'handguard_rib_1',
      'muzzle_housing',
      'muzzle_bell_wall_top',
      'muzzle_rim_top',
      'muzzle_core_disc',
      'muzzle_core_hub',
      'muzzle_vane_top',
      'sight_front_post',
      'sight_front_dot',
      'sight_rear_post_left',
      'sight_rear_dot_left',
      'stock_body',
      'stock_cheek_rest',
      'grip_body',
      'trigger_guard_bar',
      'trigger_blade',
      'trigger_shoe',
      'bolt_body',
      'bolt_core',
      'bolt_plunger_rod',
      'charging_handle_knob',
      'mag_body',
      'mag_window_front',
      'mag_band',
      'mag_cap',
      'casing_shell',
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

  it('cycles the compressor piston on the fire clip and kicks the trigger', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      12,
    )
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const fire = source.animations.find(
      (animation: { name: string }) => animation.name === 'fire',
    )
    const piston = fire.animators[groups.get('bolt').uuid]
    expect(
      piston.keyframes.some(
        (keyframe: { channel: string; data_points: { z: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].z) >= 1.3,
      ),
    ).toBe(true)
    const trigger = fire.animators[groups.get('trigger').uuid]
    expect(
      trigger.keyframes.some(
        (keyframe: { channel: string; data_points: { x: any }[] }) =>
          keyframe.channel === 'rotation' &&
          Number(keyframe.data_points[0].x) < 0,
      ),
    ).toBe(true)
  })

  it('drops and reseats the compressed-air cell on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const cell = reload.animators[groups.get('magazine').uuid]
    expect(
      cell.keyframes.some(
        (keyframe: { channel: string; data_points: { y: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].y) <= -1.4,
      ),
    ).toBe(true)
    const piston = reload.animators[groups.get('bolt').uuid]
    expect(piston.keyframes.length).toBeGreaterThan(1)
    const handle = reload.animators[groups.get('charging_handle').uuid]
    expect(handle.keyframes.length).toBeGreaterThan(1)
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
      'handguard',
      'muzzle',
      'sight_front',
      'sight_rear',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'bolt',
      'charging_handle',
      'magazine',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'accent',
      'brass',
      'copper',
      'crystal',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'label',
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
