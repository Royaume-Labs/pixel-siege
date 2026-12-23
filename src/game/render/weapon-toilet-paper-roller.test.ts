import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'toilet-paper-roller'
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

describe('toilet paper roller weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_TOILET_PAPER_ROLLER).toBe(
      'WEAPON_TOILET_PAPER_ROLLER',
    )
    expect(ASSET_IDS.WEAPON_REMOTE_EXPLOSIVE).not.toBe(
      ASSET_IDS.WEAPON_TOILET_PAPER_ROLLER,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(98)
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'grip_body_core',
      'trigger_blade',
      'chassis_body_x',
      'foregrip_rib_2',
      'fork_arm_l_y',
      'axle_nut_r',
      'motor_body_core',
      'motor_fin_3',
      'gearbox_plate',
      'sight_front',
      'battery_pack_x',
      'pump_handle_core',
      'pump_knob',
      'roll_mid_y',
      'roll_top',
      'roll_core_l',
      'roll_label',
      'drum_body_x',
      'strip_feed',
      'chute_wall_l',
      'chute_lip_r',
      'tear_tooth_2',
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
    expect(model.animations.map((animation: { name: any }) => animation.name)).toHaveLength(24)
  })

  it('embeds the weapon tree, 24 character-rig clips and the material families', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of [
      'grip',
      'trigger_guard',
      'trigger',
      'handguard',
      'fuze',
      'charging_handle',
      'magazine',
      'winding_drum',
      'roller',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'brass',
      'cardboard',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'paper',
      'polymer',
      'rubber',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
  })
})

describe('toilet paper roller weapon-part animation audit', () => {
  const readBuffer = () => {
    const buffer = readFileSync(GLB_PATH)
    const jsonLength = buffer.readUInt32LE(12)
    const json = JSON.parse(
      buffer.subarray(20, 20 + jsonLength).toString('utf8'),
    )
    const bin = buffer.subarray(20 + jsonLength + 8)
    const floats = (index: string | number) => {
      const accessor = json.accessors[index]
      const view = json.bufferViews[accessor.bufferView]
      const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
      const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type]
      const out = new Float32Array(accessor.count * width)
      for (let i = 0; i < out.length; i += 1) {
        out[i] = bin.readFloatLE(start + i * 4)
      }
      return out
    }
    return { json, floats }
  }

  const channelsOf = (json: { animations: any[]; nodes: { [x: string]: { name: any } } }, floats: { (index: any): Float32Array<ArrayBuffer>; (index: any): Float32Array<ArrayBuffer>; (index: any): Float32Array<ArrayBuffer>; (arg0: any): any }, clipName: string) => {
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

  const maxAngle = ({ times, values }) => {
    let best = { time: 0, angle: 0 }
    for (let i = 0; i < times.length; i += 1) {
      const w = Math.abs(values[i * 4 + 3])
      const angle = 2 * Math.acos(Math.min(1, w)) * (180 / Math.PI)
      if (angle > best.angle) best = { time: times[i], angle }
    }
    return best
  }

  it('drives the charging handle, the winding drum and the feed roll from the source channels', () => {
    const { json, floats } = readBuffer()
    const tp = (clip: string | number[]) => channelsOf(json, floats, `tp_${clip}`)
    // 1 unit = 0.05 m: charging handle pull 0.42 unit, magazine travel 1.7 units.
    const PULL = 0.42 * 0.05

    const reload = tp('reload')
    const reloadHandle = peak(reload[`${SLUG}_charging_handle|translation`], 2)
    expect(reloadHandle.delta).toBeCloseTo(PULL, 5)
    expect(reloadHandle.time).toBeCloseTo(2.3, 2)
    const reloadDrum = maxAngle(reload[`${SLUG}_winding_drum|rotation`])
    expect(reloadDrum.angle).toBeGreaterThan(10)
    expect(reloadDrum.time).toBeGreaterThan(2.18)
    expect(reloadDrum.time).toBeLessThan(2.42)
    const magazine = peak(reload[`${SLUG}_magazine|translation`], 1)
    expect(magazine.delta).toBeCloseTo(-1.7 * 0.05, 4)
    expect(magazine.time).toBeGreaterThanOrEqual(1.0)
    expect(magazine.time).toBeLessThanOrEqual(1.15)

    for (const [clip, [from, to]] of [
      ['inspect', [1.85, 2.14]],
      ['equip', [0.22, 0.44]],
    ]) {
      const channels = tp(clip)
      const handle = peak(channels[`${SLUG}_charging_handle|translation`], 2)
      expect(handle.delta, clip).toBeCloseTo(PULL, 5)
      expect(handle.time, clip).toBeGreaterThanOrEqual(from - 0.001)
      expect(handle.time, clip).toBeLessThanOrEqual(to + 0.001)
      const drum = maxAngle(channels[`${SLUG}_winding_drum|rotation`])
      expect(drum.angle, clip).toBeGreaterThan(10)
      expect(drum.time, clip).toBeGreaterThanOrEqual(from - 0.001)
      expect(drum.time, clip).toBeLessThanOrEqual(to + 0.001)
    }
    // The feed roll stays put while the weapon is only inspected.
    const inspectRoll = maxAngle(tp('inspect')[`${SLUG}_magazine|rotation`])
    expect(inspectRoll.angle).toBeCloseTo(0, 3)

    // Trigger blade rotates in fire and during the reload press at 2.42-2.60 s.
    for (const [clip, window] of [
      ['fire', [0.02, 0.08]],
      ['reload', [2.42, 2.6]],
    ]) {
      const trigger = maxAngle(tp(clip)[`${SLUG}_trigger|rotation`])
      expect(trigger.angle, clip).toBeGreaterThan(10)
      expect(trigger.time, clip).toBeGreaterThanOrEqual(window[0] - 0.001)
      expect(trigger.time, clip).toBeLessThanOrEqual(window[1] + 0.001)
    }
    // The feed roll spins in fire: mechanical consequence of the shot.
    const fireRoll = maxAngle(tp('fire')[`${SLUG}_magazine|rotation`])
    expect(fireRoll.angle).toBeGreaterThan(10)
  })

  it('keeps the weapon piece tracks identical between first and third person', () => {
    const { json, floats } = readBuffer()
    const parts = new Set(
      json.nodes
        .map((node: { name: any }) => node.name)
        .filter((name: string) => name.startsWith(`${SLUG}_`)),
    )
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
      const fp = channelsOf(json, floats, `fp_${state}`)
      const tp = channelsOf(json, floats, `tp_${state}`)
      const pieceTracks = (channels: { [s: string]: unknown } | ArrayLike<unknown>) =>
        Object.fromEntries(
          Object.entries(channels)
            .filter(([key]) => parts.has(key.split('|')[0]))
            .map(([key, value]) => [
              key,
              [Array.from(value.times), Array.from(value.values)],
            ]),
        )
      expect(pieceTracks(tp), state).toEqual(pieceTracks(fp))
    }
  })
})
