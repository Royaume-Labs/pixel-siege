import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'double-barrel-shotgun'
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

describe('double-barrel shotgun weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_DOUBLE_BARREL_SHOTGUN).toBe(
      'WEAPON_DOUBLE_BARREL_SHOTGUN',
    )
    expect(ASSET_IDS.WEAPON_SHOTGUN).not.toBe(
      ASSET_IDS.WEAPON_DOUBLE_BARREL_SHOTGUN,
    )
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(106)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(18)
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
      'breech_face',
      'receiver_hinge_pin',
      'lever_arm',
      'lever_paddle',
      'trigger_blade_front',
      'trigger_blade_rear',
      'barrel_left',
      'barrel_right',
      'barrel_top_rib',
      'barrel_band_front',
      'muzzle_choke_left',
      'muzzle_choke_right',
      'muzzle_bore_left',
      'sight_front_bead',
      'forend_body',
      'forend_latch',
      'mag_shell_left',
      'mag_brass_left',
      'mag_extractor_star',
      'bolt_body',
      'saddle_shell_1',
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

  it('breaks the action open on the reload, inspect and equip clips', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groupByName = new Map(
      source.groups.map((group: { name: any }) => [group.name, group]),
    )
    const barrel = groupByName.get('barrel')
    const shells = groupByName.get('magazine')
    const lever = groupByName.get('charging_handle')
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    for (const group of [barrel, shells]) {
      const animator = reload.animators[group.uuid]
      expect(animator).toBeDefined()
      const tilt = animator.keyframes
        .filter((keyframe: { channel: string }) => keyframe.channel === 'rotation')
        .map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x))
      expect(Math.min(...tilt)).toBeLessThan(-20)
      expect(Math.max(...tilt)).toBe(0)
    }
    const leverTurn = reload.animators[lever.uuid].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'rotation')
      .map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y))
    expect(Math.min(...leverTurn)).toBeLessThan(-20)
    expect(Math.max(...leverTurn)).toBe(0)
    for (const clipName of ['inspect', 'equip']) {
      const clip = source.animations.find(
        (animation: { name: string }) => animation.name === clipName,
      )
      const animator = clip.animators[barrel.uuid]
      expect(animator).toBeDefined()
      const tilt = animator.keyframes
        .filter((keyframe: { channel: string }) => keyframe.channel === 'rotation')
        .map((keyframe: { data_points: { x: any }[] }) => Number(keyframe.data_points[0].x))
      expect(Math.min(...tilt)).toBeLessThan(-8)
    }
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
      'grip',
      'stock',
      'handguard',
      'charging_handle',
      'barrel',
      'magazine',
      'bolt',
      'muzzle',
      'shell_saddle',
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
      'rubber',
      'wood',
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
      `${SLUG}_barrel`,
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
    expect(fireTargets).toContain(`${SLUG}_trigger`)
    expect(fireTargets).toContain(`${SLUG}_ejected_casing`)
  })
})
