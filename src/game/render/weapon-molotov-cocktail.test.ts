import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'molotov-cocktail'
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

describe('molotov cocktail weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_MOLOTOV_COCKTAIL).toBe('WEAPON_MOLOTOV_COCKTAIL')
    expect(ASSET_IDS.WEAPON_MOLOTOV_COCKTAIL).not.toBe(
      ASSET_IDS.WEAPON_FLASHBANG,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(52)
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'body_core',
      'fuel_core',
      'fuel_surface_y',
      'label_front',
      'label_badge',
      'base_punt',
      'shoulder_high_core',
      'neck_core',
      'mouth_lip_x',
      'cap_top',
      'cap_crown_x',
      'rag_collar_x',
      'rag_knot',
      'rag_tail_3',
      'ember_tip',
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
    expect(model.animations.map((animation: { name: any }) => animation.name)).toHaveLength(36)
  })

  it('embeds the weapon tree, 36 character-rig clips and part tracks', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of ['grip', 'handguard', 'magazine', 'charging_handle']) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((material: { name: any }) => material.name).sort()).toEqual([
      'brass',
      'emissive',
      'fabric',
      'fabric_olive',
      'glass',
      'glove_dark',
      'label',
      'liquid',
    ])
    expect(json.animations.map((animation: { name: any }) => animation.name)).toHaveLength(36)
    const reload = json.animations.find(
      (animation: { name: string }) => animation.name === 'tp_reload',
    )
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      'hand_left',
      `${SLUG}_magazine`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
  })
})
