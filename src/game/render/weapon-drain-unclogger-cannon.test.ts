import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'drain-unclogger-cannon'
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

describe('drain unclogger cannon weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_DRAIN_UNCLOGGER_CANNON).toBe(
      'WEAPON_DRAIN_UNCLOGGER_CANNON',
    )
    expect(ASSET_IDS.WEAPON_WATER_BALLOON_LAUNCHER).not.toBe(
      ASSET_IDS.WEAPON_DRAIN_UNCLOGGER_CANNON,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(119)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(15)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_hazard_panel',
      'receiver_gauge_needle',
      'receiver_air_valve',
      'receiver_tank_body',
      'receiver_tank_band_front',
      'receiver_tank_valve',
      'receiver_carry_handle',
      'barrel_tube',
      'barrel_hazard_band',
      'barrel_coupling_rear',
      'barrel_lug',
      'muzzle_bell',
      'muzzle_lip',
      'muzzle_bore',
      'muzzle_plunger_ferrule',
      'muzzle_plunger_shaft',
      'muzzle_plunger_cup',
      'muzzle_plunger_cup_lip',
      'handguard_body',
      'handguard_panel_left',
      'sight_rear_base',
      'sight_front_post',
      'stock_butt',
      'stock_butt_pad',
      'trigger_blade',
      'trigger_guard_bottom',
      'grip_upper',
      'grip_panel_left',
      'mag_drum_body',
      'mag_drum_band_front',
      'mag_drum_window_left',
      'mag_drum_plunger_tip',
      'bolt_body',
      'bolt_firing_pin',
      'charging_handle_knob',
      'casing_shell',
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
      'emissive',
      'fabric_olive',
      'glass-green',
      'glove_dark',
      'iron',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
      'rubber-red',
      'wood',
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
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
  })
})
