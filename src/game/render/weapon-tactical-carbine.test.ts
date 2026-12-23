import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'tactical-carbine'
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

describe('tactical carbine weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_TACTICAL_CARBINE).toBe('WEAPON_TACTICAL_CARBINE')
    expect(ASSET_IDS.WEAPON_BATTLE_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_TACTICAL_CARBINE,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(118)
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
      'receiver_panel_left',
      'receiver_qd_socket_left',
      'receiver_qd_socket_right',
      'gas_regulator',
      'gas_regulator_dial',
      'bayonet_lug',
      'muzzle_crown',
      'muzzle_port_top_1',
      'muzzle_port_top_2',
      'stock_hinge',
      'stock_comb_rise',
      'mag_witness_1',
      'mag_witness_3',
      'selector_mark_safe',
      'selector_mark_fire',
      'selector_dot_fire',
      'sight_rear_knob_left',
      'sight_rear_knob_right',
      'sight_front_tip',
      'charging_handle_knob',
      'receiver_charging_pin',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    for (const removed of [
      'burst_counter_base',
      'burst_counter_face',
      'burst_led_1',
      'burst_led_2',
      'burst_led_3',
      'burst_selector_detent_1',
      'burst_selector_detent_2',
      'burst_selector_detent_3',
      'muzzle_port_top_3',
      'scope_tube',
      'suppressor_body',
    ]) {
      expect(names).not.toContain(removed)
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
    for (const name of [
      'hand_right',
      'hand_left',
      'arm_lower_left',
      'f_index_1_right',
      `${SLUG}-weapon`,
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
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
      'handguard',
      'foregrip',
      'barrel',
      'sight_rear',
      'sight_front',
      'muzzle',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'magazine',
      'bolt',
      'charging_handle',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'emissive',
      'fabric_olive',
      'glove_dark',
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
    const clips = json.animations.map((a: { name: any }) => a.name)
    for (const state of states) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
    expect(clips).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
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
  })

  it('racks the charging handle and presses the trigger in the right windows', () => {
    const buffer = readFileSync(GLB_PATH)
    const jsonLength = buffer.readUInt32LE(12)
    const json = JSON.parse(
      buffer.subarray(20, 20 + jsonLength).toString('utf8'),
    )
    const bin = buffer.subarray(20 + jsonLength + 8)
    const floats = (index: string | number) => {
      const accessor = json.accessors[index]
      const view = json.bufferViews[accessor.bufferView]
      const start = view.byteOffset ?? 0
      const slice = bin.subarray(start, start + view.byteLength)
      return new Float32Array(
        slice.buffer.slice(
          slice.byteOffset,
          slice.byteOffset + slice.byteLength,
        ),
      )
    }
    const channels = (clipName: string | number[]) => {
      const clip = json.animations.find((a: { name: any }) => a.name === clipName)
      const out = {}
      for (const channel of clip.channels) {
        const node = json.nodes[channel.target.node].name
        const sampler = clip.samplers[channel.sampler]
        out[`${node}|${channel.target.path}`] = {
          times: floats(sampler.input),
          values: floats(sampler.output),
        }
      }
      return out
    }
    const peak = ({ times, values }: any, component: number) => {
      const base = values[component]
      let best = { time: 0, delta: 0 }
      for (let i = 0; i < times.length; i += 1) {
        const delta = values[i * 3 + component] - base
        if (Math.abs(delta) > Math.abs(best.delta)) {
          best = { time: times[i], delta }
        }
      }
      return best
    }
    const reload = channels('tp_reload')
    const reloadBolt = peak(reload[`${SLUG}_bolt|translation`], 2)
    const reloadHandle = peak(reload[`${SLUG}_charging_handle|translation`], 2)
    // 1 unit = 0.05 m: bolt 1.40 units, charging handle 1.50 units, one window.
    expect(reloadBolt.delta).toBeCloseTo(0.07, 5)
    expect(reloadHandle.delta).toBeCloseTo(0.075, 5)
    expect(reloadBolt.time).toBeCloseTo(reloadHandle.time, 2)
    // Magazine travel 3.05 units (0.1525 m), inside the 0.50 m arm reach.
    const magazine = peak(reload[`${SLUG}_magazine|translation`], 1)
    expect(magazine.delta).toBeLessThan(-0.14)
    expect(magazine.delta).toBeGreaterThan(-0.17)

    const inspect = channels('tp_inspect')
    const inspectHandle = peak(
      inspect[`${SLUG}_charging_handle|translation`],
      2,
    )
    const inspectBolt = peak(inspect[`${SLUG}_bolt|translation`], 2)
    expect(inspectHandle.delta).toBeCloseTo(0.075, 5)
    expect(inspectBolt.delta).toBeCloseTo(0.07, 5)
    expect(inspectHandle.time).toBeGreaterThanOrEqual(1.85)
    expect(inspectHandle.time).toBeLessThanOrEqual(2.14)

    const equip = channels('tp_equip')
    const equipHandle = peak(equip[`${SLUG}_charging_handle|translation`], 2)
    const equipBolt = peak(equip[`${SLUG}_bolt|translation`], 2)
    expect(equipHandle.delta).toBeCloseTo(0.075, 5)
    expect(equipBolt.delta).toBeCloseTo(0.07, 5)
    expect(equipHandle.time).toBeGreaterThanOrEqual(0.22)
    expect(equipHandle.time).toBeLessThanOrEqual(0.44)

    // Trigger blade rotates in fire and during the reload press at 2.42-2.60 s.
    for (const [clip, window] of [
      ['tp_fire', [0.02, 0.08]],
      ['tp_reload', [2.42, 2.6]],
    ]) {
      const trigger = channels(clip)[`${SLUG}_trigger|rotation`]
      let maxAngle = 0
      let at = 0
      for (let i = 0; i < trigger.times.length; i += 1) {
        const w = Math.abs(trigger.values[i * 4 + 3])
        const angle = 2 * Math.acos(Math.min(1, w)) * (180 / Math.PI)
        if (angle > maxAngle) {
          maxAngle = angle
          at = trigger.times[i]
        }
      }
      expect(maxAngle, clip).toBeGreaterThan(10)
      expect(at, clip).toBeGreaterThanOrEqual(window[0] - 0.001)
      expect(at, clip).toBeLessThanOrEqual(window[1] + 0.001)
    }
  })
})
