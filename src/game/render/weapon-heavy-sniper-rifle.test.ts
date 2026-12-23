import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'heavy-sniper-rifle'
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

describe('heavy sniper rifle weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_HEAVY_SNIPER_RIFLE).toBe(
      'WEAPON_HEAVY_SNIPER_RIFLE',
    )
    expect(ASSET_IDS.WEAPON_ANTI_MATERIEL_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_HEAVY_SNIPER_RIFLE,
    )
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_HEAVY_SNIPER_RIFLE]).toBe(
      'models/weapons/heavy-sniper-rifle.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(160)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(17)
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
      'receiver_lower',
      'receiver_tang',
      'receiver_panel_left',
      'receiver_ring_front',
      'ejection_port_lip',
      'receiver_bolt_stop',
      'receiver_magwell',
      'rail_base',
      'rail_tooth_10',
      'scope_mount_front',
      'scope_ring_front',
      'scope_tube_main',
      'scope_turret_top',
      'scope_turret_mark',
      'scope_objective_bell',
      'scope_objective_lens',
      'scope_sunshade_top',
      'scope_eyepiece_ring',
      'scope_focus_ring',
      'scope_level_bubble',
      'trigger_guard_bottom',
      'trigger_blade',
      'safety_lever',
      'grip_low',
      'grip_cap',
      'stock_comb',
      'stock_cheek_riser',
      'stock_butt_pad',
      'stock_monopod_leg',
      'stock_monopod_foot',
      'handguard_body',
      'handguard_cap_front',
      'handguard_rail_top',
      'barrel_chamber',
      'barrel_main',
      'barrel_flute_left',
      'bipod_mount',
      'bipod_leg_left',
      'bipod_foot_left',
      'muzzle_brake_body',
      'muzzle_baffle_2',
      'muzzle_port_top_1',
      'muzzle_crown',
      'muzzle_bore',
      'mag_body',
      'mag_base_plate',
      'mag_round_case',
      'bolt_body',
      'charging_bar',
      'charging_knob',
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

  it('cycles the bolt and bolt handle with a lifted handle', () => {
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
    const lift = (clip: { animators: { [x: string]: any } }, group: unknown) => {
      const animator = clip.animators[group.uuid]
      expect(animator).toBeDefined()
      return animator.keyframes
        .filter((keyframe: { channel: string }) => keyframe.channel === 'rotation')
        .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    }
    for (const stateName of ['fire', 'equip', 'inspect', 'reload']) {
      const clip = source.animations.find(
        (animation: { name: string }) => animation.name === stateName,
      )
      for (const name of ['charging_handle', 'bolt']) {
        const values = slide(clip, groupByName.get(name))
        expect(Math.max(...values)).toBeGreaterThan(1)
        expect(Math.min(...values)).toBe(0)
      }
      const angles = lift(clip, groupByName.get('charging_handle'))
      expect(Math.max(...angles)).toBeGreaterThan(45)
      expect(angles[0]).toBe(0)
      expect(angles[angles.length - 1]).toBe(0)
    }
  })

  it('removes and reseats the box magazine on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groupByName = new Map(
      source.groups.map((group: { name: any }) => [group.name, group]),
    )
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const magazine = reload.animators[
      groupByName.get('magazine').uuid
    ].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
      .sort((a: { time: number }, b: { time: number }) => a.time - b.time)
    const ys = magazine.map((keyframe: { data_points: { y: any }[] }) => Number(keyframe.data_points[0].y))
    expect(ys[0]).toBe(0)
    expect(ys[ys.length - 1]).toBe(0)
    expect(Math.min(...ys)).toBeLessThan(-1)
    // One pull out, one push back in: the vertical travel crosses zero twice.
    let crossings = 0
    for (let index = 1; index < ys.length; index += 1) {
      if (ys[index] === 0 && ys[index - 1] !== 0) crossings += 1
    }
    expect(crossings).toBe(1)
    for (const keyframe of magazine) {
      expect(Number(keyframe.data_points[0].z)).toBeLessThan(0.3)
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
      `${SLUG}_scope`,
      `${SLUG}_bipod`,
      `${SLUG}_receiver`,
      `${SLUG}_barrel`,
      `${SLUG}_muzzle`,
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
      'scope',
      'trigger_guard',
      'trigger',
      'safety',
      'handguard',
      'barrel',
      'bipod',
      'muzzle',
      'stock',
      'grip',
      'magazine',
      'bolt',
      'charging_handle',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((material: { name: any }) => material.name).sort()).toEqual([
      'brass',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'lens-blue',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.meshes).toHaveLength(18)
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
  })
})
