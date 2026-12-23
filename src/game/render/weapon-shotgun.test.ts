import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'shotgun'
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
      source.groups.map((group: { name: any }) => [group.name, group]),
    )
    const pump = groupByName.get('charging_handle')
    const bolt = groupByName.get('bolt')
    for (const clipName of ['fire', 'reload']) {
      const clip = source.animations.find(
        (animation: { name: string }) => animation.name === clipName,
      )
      for (const group of [pump, bolt]) {
        const animator = clip.animators[group.uuid]
        expect(animator).toBeDefined()
        const slide = animator.keyframes
          .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
          .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
        expect(Math.max(...slide)).toBeGreaterThan(1)
        expect(Math.min(...slide)).toBe(0)
      }
    }
    const magazine = groupByName.get('magazine')
    const reload = source.animations.find(
      (animation: { name: string }) => animation.name === 'reload',
    )
    // The tube magazine stays on the gun: no detach on reload.
    const magazineSlide = reload.animators[magazine.uuid].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
      .map((keyframe: { data_points: { z: any }[] }) => Number(keyframe.data_points[0].z))
    expect(Math.max(...magazineSlide)).toBe(0)
    expect(Math.min(...magazineSlide)).toBe(0)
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
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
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
    const fire = json.animations.find((a: { name: string }) => a.name === 'fp_fire')
    const fireTargets = fire.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    expect(fireTargets).toContain(`${SLUG}_charging_handle`)
    expect(fireTargets).toContain(`${SLUG}_ejected_casing`)
  })
})

describe('shotgun weapon-part animation audit', () => {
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
      const start = view.byteOffset ?? 0
      const slice = bin.subarray(start, start + view.byteLength)
      return new Float32Array(
        slice.buffer.slice(
          slice.byteOffset,
          slice.byteOffset + slice.byteLength,
        ),
      )
    }
    return { json, floats }
  }

  it('cycles the pump, presses the trigger and loads shells in the right windows', () => {
    const { json, floats } = readBuffer()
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
    // 1 unit = 0.05 m: pump 1.22 units, bolt 1.10 units, one rack window.
    const reloadPump = peak(reload[`${SLUG}_charging_handle|translation`], 2)
    const reloadBolt = peak(reload[`${SLUG}_bolt|translation`], 2)
    expect(reloadPump.delta).toBeCloseTo(0.061, 4)
    expect(reloadBolt.delta).toBeCloseTo(0.055, 4)
    expect(reloadPump.time).toBeGreaterThanOrEqual(2.18)
    expect(reloadPump.time).toBeLessThanOrEqual(2.44)
    expect(reloadBolt.time).toBeGreaterThanOrEqual(2.2)
    expect(reloadBolt.time).toBeLessThanOrEqual(2.44)
    // The shell carrier drops 3.05 units (0.1525 m) into the loading port,
    // along the vertical only: the tube magazine never slides off the barrel.
    const carrier = peak(reload[`${SLUG}_magazine|translation`], 1)
    expect(carrier.delta).toBeCloseTo(-0.1525, 4)
    expect(carrier.time).toBeGreaterThanOrEqual(1.0)
    expect(carrier.time).toBeLessThanOrEqual(1.15)
    const carrierSlide = peak(reload[`${SLUG}_magazine|translation`], 2)
    expect(carrierSlide.delta).toBeCloseTo(0, 5)
    // The source root dips while the left hand works the loading port.
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const rootGroup = source.groups.find((group: { name: string }) => group.name === SLUG)
    const sourceReload = source.animations.find((a: { name: string }) => a.name === 'reload')
    const rootPosition = sourceReload.animators[rootGroup.uuid].keyframes
      .filter((keyframe: { channel: string }) => keyframe.channel === 'position')
      .map((keyframe: { time: any; data_points: { y: any }[] }) => ({
        time: keyframe.time,
        y: Number(keyframe.data_points[0].y),
      }))
    expect(rootPosition.map((keyframe: { time: any }) => keyframe.time)).toEqual([
      0, 0.45, 2.05, 2.35, 2.8,
    ])
    expect(rootPosition[1].y).toBeCloseTo(0.11, 4)
    expect(rootPosition[2].y).toBeCloseTo(0.11, 4)

    const inspect = channels('tp_inspect')
    const inspectPump = peak(inspect[`${SLUG}_charging_handle|translation`], 2)
    const inspectBolt = peak(inspect[`${SLUG}_bolt|translation`], 2)
    expect(inspectPump.delta).toBeCloseTo(0.061, 4)
    expect(inspectBolt.delta).toBeCloseTo(0.055, 4)
    expect(inspectPump.time).toBeGreaterThanOrEqual(1.85)
    expect(inspectPump.time).toBeLessThanOrEqual(2.14)

    const equip = channels('tp_equip')
    const equipPump = peak(equip[`${SLUG}_charging_handle|translation`], 2)
    const equipBolt = peak(equip[`${SLUG}_bolt|translation`], 2)
    expect(equipPump.delta).toBeCloseTo(0.061, 4)
    expect(equipBolt.delta).toBeCloseTo(0.055, 4)
    expect(equipPump.time).toBeGreaterThanOrEqual(0.22)
    expect(equipPump.time).toBeLessThanOrEqual(0.44)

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
