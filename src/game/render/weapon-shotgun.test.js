import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.js'

const SLUG = 'shotgun'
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

describe('shotgun weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_SHOTGUN).toBe('WEAPON_SHOTGUN')
    expect(ASSET_IDS.WEAPON_SUPPRESSED_MACHINE_GUN).not.toBe(
      ASSET_IDS.WEAPON_SHOTGUN,
    )
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(107)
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
      'ejection_port_lip',
      'loading_port_lip',
      'rail_base',
      'sight_rear_base',
      'sight_rear_dot_left',
      'trigger_guard_bottom',
      'trigger_blade',
      'grip_low',
      'stock_body',
      'stock_butt_pad',
      'barrel_main',
      'barrel_rib_top',
      'mag_tube_front',
      'mag_cap',
      'handguard_rail_left',
      'pump_body',
      'pump_front_cap',
      'pump_rib_1',
      'mag_carrier',
      'mag_carrier_shell',
      'mag_carrier_brass',
      'bolt_body',
      'muzzle_choke',
      'muzzle_bore',
      'sight_front_post',
      'sight_front_bead',
      'saddle_shell_1',
      'saddle_brass_1',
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

  it('cycles the pump fore-end and the bolt on the fire and reload clips', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groupByName = new Map(
      source.groups.map((group) => [group.name, group]),
    )
    const pump = groupByName.get('charging_handle')
    const bolt = groupByName.get('bolt')
    for (const clipName of ['fire', 'reload']) {
      const clip = source.animations.find(
        (animation) => animation.name === clipName,
      )
      for (const group of [pump, bolt]) {
        const animator = clip.animators[group.uuid]
        expect(animator).toBeDefined()
        const slide = animator.keyframes
          .filter((keyframe) => keyframe.channel === 'position')
          .map((keyframe) => Number(keyframe.data_points[0].z))
        expect(Math.max(...slide)).toBeGreaterThan(1)
        expect(Math.min(...slide)).toBe(0)
      }
    }
    const magazine = groupByName.get('magazine')
    const reload = source.animations.find(
      (animation) => animation.name === 'reload',
    )
    // The tube magazine stays on the gun: no detach on reload.
    const magazineSlide = reload.animators[magazine.uuid].keyframes
      .filter((keyframe) => keyframe.channel === 'position')
      .map((keyframe) => Number(keyframe.data_points[0].z))
    expect(Math.max(...magazineSlide)).toBe(0)
    expect(Math.min(...magazineSlide)).toBe(0)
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
      `${SLUG}_barrel`,
      `${SLUG}_charging_handle`,
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_ejected_casing`,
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
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m) => m.name).sort()).toEqual([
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
    const fire = json.animations.find((a) => a.name === 'fp_fire')
    const fireTargets = fire.channels.map(
      (channel) => json.nodes[channel.target.node].name,
    )
    expect(fireTargets).toContain(`${SLUG}_charging_handle`)
    expect(fireTargets).toContain(`${SLUG}_ejected_casing`)
  })
})
