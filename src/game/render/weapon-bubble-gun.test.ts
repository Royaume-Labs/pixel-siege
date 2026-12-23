import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'bubble-gun'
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

describe('bubble gun weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_BUBBLE_GUN).toBe('WEAPON_BUBBLE_GUN')
    expect(ASSET_IDS.WEAPON_PROPULSION_CANNON).not.toBe(
      ASSET_IDS.WEAPON_BUBBLE_GUN,
    )
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_BUBBLE_GUN]).toBe(
      'models/weapons/bubble-gun.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(129)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(15)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_motor_housing',
      'receiver_gauge_needle',
      'barrel_tube',
      'barrel_shroud',
      'barrel_air_cylinder',
      'muzzle_glow_core',
      'wand_hoop_right',
      'wand_film_center',
      'wand_film_sheen',
      'handguard_body',
      'sight_front_post',
      'sight_front_bubble',
      'sight_rear_base',
      'stock_butt_pad',
      'grip_body',
      'grip_cap',
      'trigger_blade',
      'bolt_piston_head',
      'charging_handle_knob',
      'mag_bottle_body',
      'mag_cap',
      'mag_base_lip',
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

  it('spins the bubble wand hoop on the fire clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const fire = source.animations.find(
      (animation: { name: string }) => animation.name === 'fire',
    )
    const wand = fire.animators[groups.get('bubble_wand').uuid]
    const spin = wand.keyframes.filter(
      (keyframe: { channel: string }) => keyframe.channel === 'rotation',
    )
    expect(spin.length).toBeGreaterThanOrEqual(5)
    expect(
      Math.max(...spin.map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))),
    ).toBe(360)
    const trigger = fire.animators[groups.get('trigger').uuid]
    expect(
      trigger.keyframes.some(
        (keyframe: { channel: string; data_points: { x: any }[] }) =>
          keyframe.channel === 'rotation' &&
          Number(keyframe.data_points[0].x) <= -14,
      ),
    ).toBe(true)
  })

  it('drops and reseats the soap reservoir on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      12,
    )
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
    const bottle = reload.animators[groups.get('magazine').uuid]
    expect(
      bottle.keyframes.some(
        (keyframe: { channel: string; data_points: { y: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].y) <= -1.5,
      ),
    ).toBe(true)
    const bolt = reload.animators[groups.get('bolt').uuid]
    expect(bolt.keyframes.length).toBeGreaterThan(1)
    const trigger = reload.animators[groups.get('trigger').uuid]
    expect(
      trigger.keyframes.some(
        (keyframe: { channel: string; data_points: { x: any }[] }) =>
          keyframe.channel === 'rotation' &&
          Number(keyframe.data_points[0].x) <= -14,
      ),
    ).toBe(true)
    const charging = reload.animators[groups.get('charging_handle').uuid]
    expect(
      charging.keyframes.some(
        (keyframe: { channel: string; data_points: { z: any }[] }) =>
          keyframe.channel === 'position' &&
          Number(keyframe.data_points[0].z) >= 0.7,
      ),
    ).toBe(true)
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
      'bubble_wand',
      'sight_front',
      'sight_rear',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'bolt',
      'charging_handle',
      'magazine',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'accent',
      'brass',
      'cream',
      'emissive',
      'fabric_olive',
      'film',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
      'soap-blue',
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
    const fire = json.animations.find((a: { name: string }) => a.name === 'fp_fire')
    const fireTargets = fire.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      `${SLUG}_trigger`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
      `${SLUG}_bubble_wand`,
    ]) {
      expect(fireTargets).toContain(node)
    }
  })
})
