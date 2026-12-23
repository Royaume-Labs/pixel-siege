import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'automatic-shotgun'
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

describe('automatic shotgun weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_AUTOMATIC_SHOTGUN).toBe('WEAPON_AUTOMATIC_SHOTGUN')
    expect(ASSET_IDS.WEAPON_SHOTGUN).not.toBe(
      ASSET_IDS.WEAPON_AUTOMATIC_SHOTGUN,
    )
    expect(ASSET_IDS.WEAPON_SEMI_AUTOMATIC_SHOTGUN).not.toBe(
      ASSET_IDS.WEAPON_AUTOMATIC_SHOTGUN,
    )
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(169)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(19)
    const clips = source.animations.map((animation: { name: any }) => animation.name)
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
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'ejection_port_lip',
      'mag_well_lip',
      'selector_lever',
      'selector_paddle',
      'selector_auto_mark',
      'rail_base',
      'sight_rear_ring_top',
      'sight_rear_dot_left',
      'trigger_guard_bottom',
      'trigger_blade',
      'grip_low',
      'stock_tube',
      'stock_body',
      'stock_butt_pad',
      'handguard_body',
      'handguard_vent_left_1',
      'foregrip_mount',
      'foregrip_grip',
      'charging_handle_bar',
      'charging_handle_knob_left',
      'charging_handle_knob_right',
      'barrel_main',
      'barrel_shroud_left',
      'barrel_vent_left_1',
      'gas_piston_rod',
      'drum_feed_tower',
      'drum_feed_shell',
      'drum_feed_brass',
      'drum_body',
      'drum_face_plate',
      'drum_hub',
      'drum_winding_key',
      'drum_latch',
      'bolt_body',
      'muzzle_brake',
      'muzzle_bore',
      'sight_front_post',
      'sight_front_bead',
      'safety_button',
      'casing_shell',
      'casing_brass',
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

  it('cycles the bolt and charging handle and ratchets the drum on the fire clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groupByName = new Map(
      source.groups.map((group: { name: any }) => [group.name, group]),
    )
    const slide = (clip: { animators: { [x: string]: any } }, group: unknown) => {
      const animator = clip.animators[group.uuid]
      expect(animator).toBeDefined()
      return animator.keyframes
        .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
        .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    }
    const fire = source.animations.find(
      (animation: { name: string }) => animation.name === 'fire',
    )
    for (const name of ['charging_handle', 'bolt']) {
      const values = slide(fire, groupByName.get(name))
      expect(Math.max(...values)).toBeGreaterThan(1)
      expect(Math.min(...values)).toBe(0)
    }
    const drum = fire.animators[groupByName.get('magazine').uuid].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'rotation')
      .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    expect(Math.max(...drum)).toBeGreaterThan(10)
    expect(Math.min(...drum)).toBe(0)
  })

  it('drops the drum magazine out of the well and racks the bolt on reload', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groupByName = new Map(
      source.groups.map((group: { name: any }) => [group.name, group]),
    )
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const magazine = reload.animators[groupByName.get('magazine').uuid]
    const drop = magazine.keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
      .sort((a: { time: number }, b: { time: number }) => a.time - b.time)
    const ys = drop.map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y))
    // The drum leaves the well, waits outside the weapon, then seats back.
    expect(Math.min(...ys)).toBeLessThan(-2)
    expect(ys[0]).toBe(0)
    expect(ys[ys.length - 1]).toBe(0)
    expect(
      drop.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z)).length,
    ).toBeGreaterThan(4)
    const rack = reload.animators[
      groupByName.get('charging_handle').uuid
    ].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
      .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    expect(Math.max(...rack)).toBeGreaterThan(1)
    expect(Math.min(...rack)).toBe(0)
  })

  it('ships the rigged Blockbench project of the character-rigged weapon', () => {
    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const model = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    const groupNames = new Set(model.groups.map((group: { name: any }) => group.name))
    for (const name of [
      'hand_right',
      'hand_left',
      'arm_lower_left',
      'f_index_1_right',
      `${SLUG}-weapon`,
      `${SLUG}_barrel`,
      `${SLUG}_charging_handle`,
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_ejected_casing`,
    ]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(model.animations.map((animation: { name: any }) => animation.name)).toHaveLength(24)
  })

  it('ships one glb with the root node, part pivots and material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.version).toBe('2.0')
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of [
      'receiver',
      'top_rail',
      'sight_rear',
      'sight_front',
      'trigger_guard',
      'trigger',
      'selector',
      'grip',
      'stock',
      'handguard',
      'foregrip',
      'charging_handle',
      'barrel',
      'magazine',
      'bolt',
      'muzzle',
      'safety',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((material: { name: any }) => material.name).sort()).toEqual([
      'brass',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'hull-red',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.meshes).toHaveLength(20)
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
    const clips = json.animations.map((animation: { name: any }) => animation.name)
    for (const state of states) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
    expect(clips).toHaveLength(24)
    const reload = json.animations.find(
      (animation: { name: string }) => animation.name === 'tp_reload',
    )
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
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
    const fire = json.animations.find(
      (animation: { name: string }) => animation.name === 'fp_fire',
    )
    const fireTargets = fire.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    expect(fireTargets).toContain(`${SLUG}_charging_handle`)
    expect(fireTargets).toContain(`${SLUG}_ejected_casing`)
    expect(fireTargets).toContain(`${SLUG}_magazine`)
  })
})
