import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'knife'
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

describe('knife weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_KNIFE).toBe('WEAPON_KNIFE')
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_KNIFE]).toBe('models/weapons/knife.glb')
    expect(ASSET_IDS.WEAPON_MINIGUN).not.toBe(ASSET_IDS.WEAPON_KNIFE)
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(51)
    expect(source.groups.map((group: { name: any }) => group.name)).toEqual([
      SLUG,
      'blade',
      'handguard',
      'grip',
      'magazine',
      'charging_handle',
    ])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'blade_ricasso',
      'blade_body',
      'blade_spine',
      'blade_edge',
      'blade_fuller_left',
      'blade_fuller_right',
      'blade_serration_1',
      'blade_serration_5',
      'blade_tip_1',
      'blade_tip_6',
      'blade_tip_edge_1',
      'guard_center',
      'guard_top',
      'guard_bottom',
      'guard_pin_left',
      'grip_core',
      'grip_scale_left',
      'grip_scale_right',
      'grip_rib_left_1',
      'grip_rib_right_4',
      'grip_rivet_left_1',
      'grip_backstrap',
      'pommel_cap',
      'pommel_plate',
      'pommel_lanyard_ring',
      'latch_body',
      'latch_rib_1',
    ]) {
      expect(names).toContain(part)
    }
    const clips = source.animations.map((animation: { name: any }) => animation.name)
    expect(clips).toHaveLength(12)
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
      'blade',
      'handguard',
      'grip',
      'magazine',
      'charging_handle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'brass',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
      'steel',
      'steel-edge',
    ])
    expect(json.meshes).toHaveLength(7)
    expect(json.images).toHaveLength(3)
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const clips = json.animations.map((a: { name: any }) => a.name)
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
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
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
        `${SLUG}_charging_handle`,
      ]) {
        expect(targets).toContain(node)
      }
    }
    for (const clip of ['fp_fire', 'tp_fire']) {
      const fire = json.animations.find((a: { name: string }) => a.name === clip)
      const targets = fire.channels.map(
        (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
      )
      for (const node of ['hand_right', 'hand_left', 'arm_upper_right']) {
        expect(targets).toContain(node)
      }
    }
  })
})
