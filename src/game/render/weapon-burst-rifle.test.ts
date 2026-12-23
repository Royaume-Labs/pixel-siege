import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import { PlayerWeaponView } from './weapon-view.ts'
import { ModelLoader } from './model-loader.ts'

const SLUG = 'burst-rifle'
const GLB_PATH = `public/assets/models/weapons/${SLUG}.glb`
const SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const RIGGED_SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}-rigged.bbmodel`
const PREVIEW_PATH = `public/assets/models/weapons/previews/${SLUG}.png`
const TEXTURE_DIR = `public/assets/textures/weapons/${SLUG}`

const STATES = [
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
const LOOPS = ['idle', 'run', 'sprint', 'crouch', 'ads']
const DURATIONS = {
  idle: 2,
  run: 0.8,
  sprint: 0.7,
  crouch: 2,
  ads: 2,
  fire: 0.5,
  reload: 2.8,
  inspect: 2.4,
  equip: 0.6,
  unequip: 0.5,
  jump: 0.6,
  fall: 0.6,
}

function readGlb(path: string) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
  const bin = buffer.subarray(20 + jsonLength + 8)
  return { json, bin }
}

function readFloats({ json, bin }: any, index: string | number) {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const start = view.byteOffset ?? 0
  const slice = bin.subarray(start, start + view.byteLength)
  return new Float32Array(
    slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength),
  )
}

/** Channels of one clip, keyed by `<node>|<path>`. */
function clipChannels(glb: { json: any; bin?: any }, clipName: string | number[]) {
  const clip = glb.json.animations.find((a: { name: any }) => a.name === clipName)
  const channels = {}
  for (const channel of clip.channels) {
    const node = glb.json.nodes[channel.target.node].name
    const sampler = clip.samplers[channel.sampler]
    channels[`${node}|${channel.target.path}`] = {
      times: readFloats(glb, sampler.input),
      values: readFloats(glb, sampler.output),
    }
  }
  return channels
}

describe('burst rifle weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_BURST_RIFLE).toBe('WEAPON_BURST_RIFLE')
    expect(ASSET_IDS.WEAPON_BURST_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_ASSAULT_RIFLE,
    )
  })

  it('keeps the weapon-only source with the twelve weapon clips', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(111)
    expect(source.groups.map((group: { name: any }) => group.name)).toHaveLength(17)
    expect(source.outliner.map((node: { name: any }) => node.name)).toEqual([SLUG])
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'handguard_body',
      'foregrip_lower',
      'barrel_main',
      'sight_rear_base',
      'sight_front_post',
      'muzzle_brake',
      'stock_butt_pad',
      'grip_mid',
      'trigger_blade',
      'mag_top',
      'mag_baseplate',
      'bolt_carrier',
      'charging_handle_knob',
      'burst_counter_base',
      'burst_led_1',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    for (const removed of [
      'bipod_hinge',
      'bipod_leg_left',
      'carry_handle_bar',
    ]) {
      expect(names).not.toContain(removed)
    }
    const groups = source.groups.map((group: { name: any }) => group.name)
    for (const part of [
      'receiver',
      'top_rail',
      'sight_rear',
      'handguard',
      'foregrip',
      'barrel',
      'sight_front',
      'muzzle',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'magazine',
      'bolt',
      'charging_handle',
      'ejected_casing',
    ]) {
      expect(groups).toContain(part)
    }
    const clips = source.animations.map((animation: { name: any }) => animation.name)
    expect(clips.sort()).toEqual([...STATES].sort())
    for (const animation of source.animations) {
      expect(animation.loop).toBe(
        [...LOOPS, 'fall'].includes(animation.name) ? 'loop' : 'once',
      )
      expect(animation.length).toBe(DURATIONS[animation.name])
      for (const animator of Object.values(animation.animators)) {
        for (const keyframe of animator.keyframes) {
          expect(keyframe.interpolation).toBe('linear')
          expect(keyframe.time).toBeGreaterThanOrEqual(0)
          expect(keyframe.time).toBeLessThanOrEqual(animation.length)
        }
      }
    }
    // The model stays in Blockbench units: 1 unit = 0.05 m.
    expect(
      source.elements.find((cube: { name: string }) => cube.name === 'receiver_body').to[0],
    ).toBeCloseTo(0.416, 6)
  })

  it('keeps the five rarity atlases, the preview and the rigged project', () => {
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

    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const rigged = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    const groupNames = new Set(rigged.groups.map((group: { name: any }) => group.name))
    for (const name of [
      'hand_right',
      'hand_left',
      'arm_lower_left',
      'f_index_1_right',
      'weapon_grip_right',
      'weapon_trigger_right',
      `${SLUG}-weapon`,
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
      `${SLUG}_ejected_casing`,
    ]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(rigged.animations.map((animation: { name: any }) => animation.name)).toHaveLength(
      24,
    )
    for (const state of STATES) {
      const names = rigged.animations.map((animation: { name: any }) => animation.name)
      expect(names).toContain(`fp_${state}`)
      expect(names).toContain(`tp_${state}`)
    }
  })

  it('ships one rigged glb with the character skeleton and 24 clips', () => {
    const glb = readGlb(GLB_PATH)
    const json = glb.json
    expect(json.asset.version).toBe('2.0')
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.asset.extras.weaponScale).toBe(0.05)
    expect(json.nodes[0].name).toBe(SLUG)
    expect(json.meshes).toHaveLength(18)
    expect(json.images).toHaveLength(3)
    expect(json.samplers[0].magFilter).toBe(9728)
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const bone of [
      'root',
      'hips',
      'chest',
      'hand_right',
      'hand_left',
      'weapon_grip_right',
      'weapon_grip_left',
      'weapon_trigger_right',
      'f_index_1_right',
    ]) {
      expect(names).toContain(bone)
    }
    for (const part of [
      'receiver',
      'top_rail',
      'sight_rear',
      'handguard',
      'foregrip',
      'barrel',
      'sight_front',
      'muzzle',
      'stock',
      'grip',
      'trigger_guard',
      'trigger',
      'magazine',
      'bolt',
      'charging_handle',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    const clips = json.animations.map((animation: { name: any }) => animation.name)
    expect(clips).toHaveLength(24)
    for (const state of STATES) {
      expect(clips).toContain(`fp_${state}`)
      expect(clips).toContain(`tp_${state}`)
    }
  })

  it('gives every clip its last keyframe as duration and closes its loops', () => {
    const glb = readGlb(GLB_PATH)
    for (const view of ['fp', 'tp']) {
      for (const state of STATES) {
        const channels = clipChannels(glb, `${view}_${state}`)
        let last = 0
        for (const { times } of Object.values(channels)) {
          last = Math.max(last, times[times.length - 1])
        }
        expect(last, `${view}_${state}`).toBeCloseTo(DURATIONS[state], 4)
        if (!LOOPS.includes(state)) continue
        for (const [key, { times, values }] of Object.entries(channels)) {
          const size = values.length / times.length
          for (let i = 0; i < size; i += 1) {
            expect(values[i], `${view}_${state} ${key} loop start`).toBeCloseTo(
              values[values.length - size + i],
              5,
            )
          }
        }
      }
    }
  })

  it('keeps the weapon part tracks identical between fp_ and tp_', () => {
    const glb = readGlb(GLB_PATH)
    const partNodes = glb.json.nodes
      .map((node: { name: any }) => node.name)
      .filter((name: string) => name.startsWith(`${SLUG}_`))
    for (const state of STATES) {
      const fp = clipChannels(glb, `fp_${state}`)
      const tp = clipChannels(glb, `tp_${state}`)
      const fpParts = Object.keys(fp).filter((key) =>
        partNodes.includes(key.split('|')[0]),
      )
      const tpParts = Object.keys(tp).filter((key) =>
        partNodes.includes(key.split('|')[0]),
      )
      expect(fpParts.sort(), `fp_${state}`).toEqual(tpParts.sort())
      for (const key of fpParts) {
        expect(fp[key].times.length, `${state} ${key}`).toBe(
          tp[key].times.length,
        )
        fp[key].times.forEach((time: any, i: string | number) =>
          expect(time, `${state} ${key}`).toBeCloseTo(tp[key].times[i], 6),
        )
        fp[key].values.forEach((value: any, i: string | number) =>
          expect(value, `${state} ${key}`).toBeCloseTo(tp[key].values[i], 5),
        )
      }
    }
    // Every movable part has its own track in the clips that use it.
    const reload = clipChannels(glb, 'tp_reload')
    for (const key of [
      `${SLUG}_magazine|translation`,
      `${SLUG}_magazine|rotation`,
      `${SLUG}_bolt|translation`,
      `${SLUG}_charging_handle|translation`,
      `${SLUG}_trigger|rotation`,
    ]) {
      expect(reload[key], `reload ${key}`).toBeDefined()
    }
    const fire = clipChannels(glb, 'tp_fire')
    for (const key of [
      `${SLUG}_trigger|rotation`,
      `${SLUG}_bolt|translation`,
      `${SLUG}_charging_handle|translation`,
      `${SLUG}_ejected_casing|translation`,
      `${SLUG}_ejected_casing|rotation`,
    ]) {
      expect(fire[key], `fire ${key}`).toBeDefined()
    }
  })

  it('drives linked parts in one window and pulls the trigger with the hand', () => {
    const glb = readGlb(GLB_PATH)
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
    const reload = clipChannels(glb, 'tp_reload')
    const bolt = peak(reload[`${SLUG}_bolt|translation`], 2)
    const handle = peak(reload[`${SLUG}_charging_handle|translation`], 2)
    // 1 unit = 0.05 m: bolt 1.40 units, charging handle 1.50 units, same window.
    expect(bolt.delta).toBeCloseTo(0.07, 5)
    expect(handle.delta).toBeCloseTo(0.075, 5)
    expect(Math.abs(bolt.time - handle.time)).toBeLessThanOrEqual(0.02)
    const magazine = peak(reload[`${SLUG}_magazine|translation`], 1)
    expect(magazine.delta).toBeLessThan(-0.15)

    const inspect = clipChannels(glb, 'tp_inspect')
    const inspectBolt = peak(inspect[`${SLUG}_bolt|translation`], 2)
    const inspectHandle = peak(
      inspect[`${SLUG}_charging_handle|translation`],
      2,
    )
    expect(inspectBolt.delta).toBeCloseTo(0.07, 5)
    expect(inspectHandle.delta).toBeCloseTo(0.075, 5)
    expect(inspectHandle.time).toBeGreaterThanOrEqual(1.85)
    expect(inspectHandle.time).toBeLessThanOrEqual(2.14)

    const equip = clipChannels(glb, 'tp_equip')
    const equipBolt = peak(equip[`${SLUG}_bolt|translation`], 2)
    const equipHandle = peak(equip[`${SLUG}_charging_handle|translation`], 2)
    expect(equipBolt.delta).toBeCloseTo(0.07, 5)
    expect(equipHandle.delta).toBeCloseTo(0.075, 5)
    expect(equipHandle.time).toBeGreaterThanOrEqual(0.22)
    expect(equipHandle.time).toBeLessThanOrEqual(0.44)

    // Trigger blade rotates in fire and during the reload press at 2.42-2.60 s.
    for (const [clip, window] of [
      ['tp_fire', [0.02, 0.08]],
      ['tp_reload', [2.42, 2.6]],
    ]) {
      const trigger = clipChannels(glb, clip)[`${SLUG}_trigger|rotation`]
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

  describe('in-game weapon view', () => {
    let pipeline: { assetManager: any; modelFactory: any; modelLoader?: ModelLoader }
    const views: PlayerWeaponView[] = []

    beforeAll(async () => {
      pipeline = await createCharacterModelFactory()
    })

    afterEach(() => {
      while (views.length > 0) views.pop().dispose()
    })

    afterAll(() => {
      pipeline.assetManager.dispose()
    })

    it('loads the burst rifle through the shared weapon view', async () => {
      const view = new PlayerWeaponView({
        modelFactory: pipeline.modelFactory,
        modelId: ASSET_IDS.WEAPON_BURST_RIFLE,
      })
      views.push(view)
      await view.load()
      expect(view.loaded).toBe(true)
      expect(view.modelId).toBe(ASSET_IDS.WEAPON_BURST_RIFLE)
      expect(view.firstPerson.clips.size).toBe(24)
      expect(view.thirdPerson.clips.size).toBe(24)
      for (const state of STATES) {
        expect(view.firstPerson.clips.has(`fp_${state}`)).toBe(true)
        expect(view.thirdPerson.clips.has(`tp_${state}`)).toBe(true)
      }
      const nodes: any[] = []
      view.firstPerson.instance.object.traverse((object: { name: any }) =>
        nodes.push(object.name),
      )
      expect(nodes).toContain(`${SLUG}_magazine`)
      expect(nodes).toContain(`${SLUG}_ejected_casing`)
    })

    it('plays the ids and reload actions of the burst rifle', async () => {
      const view = new PlayerWeaponView({
        modelFactory: pipeline.modelFactory,
        modelId: ASSET_IDS.WEAPON_BURST_RIFLE,
      })
      views.push(view)
      await view.load()
      view.playAction('reload')
      expect(view.firstPerson.isPlayingClip('fp_reload')).toBe(true)
      expect(view.thirdPerson.isPlayingClip('tp_reload')).toBe(true)
      view.playAction('inspect')
      expect(view.firstPerson.isPlayingClip('fp_inspect')).toBe(true)
      expect(view.thirdPerson.isPlayingClip('tp_inspect')).toBe(true)
      view.playAction('fire')
      expect(view.firstPerson.isPlayingClip('fp_fire')).toBe(true)
      expect(view.thirdPerson.isPlayingClip('tp_fire')).toBe(true)
    })
  })
})
