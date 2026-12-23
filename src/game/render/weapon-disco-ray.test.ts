import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'disco-ray'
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

describe('disco ray weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_DISCO_RAY).toBe('WEAPON_DISCO_RAY')
    expect(ASSET_IDS.WEAPON_SHRINK_RAY_CANNON).not.toBe(
      ASSET_IDS.WEAPON_DISCO_RAY,
    )
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_DISCO_RAY]).toBe(
      'models/weapons/disco-ray.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(140)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(15)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'receiver_gauge_body',
      'receiver_gauge_needle',
      'receiver_side_panel_left',
      'receiver_label_plate',
      'receiver_stud_left_1',
      'receiver_stud_right_4',
      'barrel_main',
      'barrel_shroud_ring_1',
      'barrel_light_tube',
      'barrel_energy_cell',
      'handguard_body',
      'handguard_rib_1',
      'handguard_light_left',
      'muzzle_housing',
      'muzzle_ring_front',
      'muzzle_halo_top',
      'disco_tile_01',
      'disco_tile_33',
      'sight_front_post',
      'sight_front_dot',
      'sight_rear_base',
      'sight_rear_dot_left',
      'stock_body',
      'stock_cheek_rest',
      'grip_upper',
      'mag_body',
      'mag_window_front',
      'mag_band',
      'mag_cap',
      'bolt_body',
      'bolt_core',
      'charging_handle_knob',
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

  it('builds the mirror-ball muzzle from 33 faceted tiles and a halo ring', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const propellerEntries = source.elements.filter((cube: { name: string }) =>
      cube.name.startsWith('disco_tile_'),
    )
    expect(propellerEntries).toHaveLength(33)
    const muzzle = source.groups.find((group: { name: string }) => group.name === 'muzzle')
    for (const cube of propellerEntries) {
      expect(muzzle.children).toContain(cube.uuid)
    }
    const halo = source.elements
      .filter((cube: { name: string }) => cube.name.startsWith('muzzle_halo_'))
      .map((cube: { name: any }) => cube.name)
      .sort()
    expect(halo).toEqual([
      'muzzle_halo_bottom',
      'muzzle_halo_left',
      'muzzle_halo_right',
      'muzzle_halo_top',
    ])
    const materials = JSON.parse(
      readFileSync(`tools/weapons/materials/${SLUG}.materials.json`, 'utf8'),
    )
    const mirrorRule = materials.rules.find(
      (rule: { material: string }) => rule.material === 'mirror',
    )
    expect(mirrorRule.cubes).toHaveLength(33)
    expect(materials.default).toBe('painted-metal')
  })

  it('drops and reseats the funk cell on the reload clip', () => {
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      12,
    )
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
    const bolt = reload.animators[groups.get('bolt').uuid]
    expect(bolt.keyframes.length).toBeGreaterThan(1)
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
      'emissive-cyan',
      'emissive-gold',
      'emissive-pink',
      'fabric_olive',
      'glove_dark',
      'label',
      'metal',
      'mirror',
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
