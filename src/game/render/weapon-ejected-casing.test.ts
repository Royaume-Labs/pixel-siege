import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const WEAPONS = [
  {
    slug: 'banana-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/banana-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'heavy-assault-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/heavy-assault-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'heavy-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/heavy-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'magnum-revolver',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/magnum-revolver.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'pistol',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/pistol.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'compact-pistol',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/compact-pistol.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'semi-automatic-pistol',
    receiver: 'slide_body',
    glb: 'public/assets/models/weapons/semi-automatic-pistol.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'rocket-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/rocket-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'belt-fed-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/belt-fed-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'assault-rifle',
    receiver: 'receiver_upper',
    glb: 'public/assets/models/weapons/assault-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'battle-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/battle-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'tactical-carbine',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/tactical-carbine.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'compact-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/compact-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'high-capacity-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/high-capacity-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'high-rate-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/high-rate-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'suppressed-machine-gun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/suppressed-machine-gun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'shotgun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/shotgun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'double-barrel-shotgun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/double-barrel-shotgun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'semi-automatic-shotgun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/semi-automatic-shotgun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'automatic-shotgun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/automatic-shotgun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'semi-automatic-sniper-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/semi-automatic-sniper-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'bolt-action-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/bolt-action-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'anti-materiel-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/anti-materiel-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'heavy-sniper-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/heavy-sniper-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'double-pistol',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/double-pistol.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'minigun',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/minigun.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'burst-rifle',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/burst-rifle.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'explosive-grenade-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/explosive-grenade-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'rotary-grenade-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/rotary-grenade-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'plunger-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/plunger-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'water-balloon-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/water-balloon-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'drain-unclogger-cannon',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/drain-unclogger-cannon.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'ketchup-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/ketchup-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'sauce-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/sauce-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'confetti-cannon',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/confetti-cannon.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'fart-cannon',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/fart-cannon.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'shrink-ray-cannon',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/shrink-ray-cannon.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'propulsion-cannon',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/propulsion-cannon.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'duck-launcher',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/duck-launcher.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
  {
    slug: 'disco-ray',
    receiver: 'receiver_body',
    glb: 'public/assets/models/weapons/disco-ray.glb',
    glbClips: ['fp_fire', 'tp_fire'],
    sourceClips: ['fire'],
    scale: 0.05,
  },
]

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

function channelOutput(glb: { json: any; bin?: any }, clipName: string, nodeName: string, path: string) {
  const nodeIndex = glb.json.nodes.findIndex((n: { name: any }) => n.name === nodeName)
  expect(nodeIndex).toBeGreaterThanOrEqual(0)
  const clip = glb.json.animations.find((a: { name: any }) => a.name === clipName)
  const channel = clip.channels.find(
    (candidate: { target: { node: any; path: any } }) =>
      candidate.target.node === nodeIndex && candidate.target.path === path,
  )
  expect(channel).toBeDefined()
  const sampler = clip.samplers[channel.sampler]
  return {
    times: readFloats(glb, sampler.input),
    values: readFloats(glb, sampler.output),
  }
}

describe.each(WEAPONS)('ejected casing: $slug', (weapon) => {
  const source = JSON.parse(
    readFileSync(
      `public/assets/models/weapons/sources/${weapon.slug}.bbmodel`,
      'utf8',
    ),
  )
  const groups = new Map(source.groups.map((group: { name: any }) => [group.name, group]))
  const cubes = new Map(source.elements.map((cube: { name: any }) => [cube.name, cube]))
  const casing = cubes.get('casing_shell')
  const group = groups.get('ejected_casing')
  const receiver = cubes.get(weapon.receiver)

  it('adds an ejected_casing group whose casing is hidden inside the receiver', () => {
    expect(group).toBeDefined()
    expect(casing).toBeDefined()
    expect(group.children).toContain(casing.uuid)
    const entry = source.outliner[0].children.find(
      (child: { name: string }) => child.name === 'ejected_casing',
    )
    expect(entry).toBeDefined()
    expect(entry.children).toEqual(group.children)
    for (let axis = 0; axis < 3; axis += 1) {
      const min = Math.min(receiver.from[axis], receiver.to[axis])
      const max = Math.max(receiver.from[axis], receiver.to[axis])
      expect(Math.min(casing.from[axis], casing.to[axis])).toBeGreaterThan(
        min + 0.005,
      )
      expect(Math.max(casing.from[axis], casing.to[axis])).toBeLessThan(
        max - 0.005,
      )
      expect(group.origin[axis]).toBeCloseTo(
        (casing.from[axis] + casing.to[axis]) / 2,
        6,
      )
    }
  })

  it('ejects the casing through the port on the fire clips when the bolt recoils', () => {
    const wall = Math.max(receiver.from[0], receiver.to[0])
    const half = (casing.to[0] - casing.from[0]) / 2
    for (const clipName of weapon.sourceClips) {
      const clip = source.animations.find((a: { name: string }) => a.name === clipName)
      const animator = clip.animators[group.uuid]
      expect(animator).toBeDefined()
      const position = animator.keyframes
        .filter((k: { channel: string }) => k.channel === 'position')
        .sort((a: { time: number }, b: { time: number }) => a.time - b.time)
      const rotation = animator.keyframes.filter(
        (k: { channel: string }) => k.channel === 'rotation',
      )
      expect(position.length).toBeGreaterThan(4)
      expect(rotation.length).toBe(position.length)
      expect(position[0].time).toBe(0)
      expect(Number(position[0].data_points[0].x)).toBe(0)
      expect(Number(position[0].data_points[0].y)).toBe(0)
      expect(Number(position[0].data_points[0].z)).toBe(0)
      const leaving = position.find((k: { data_points: { x: any }[] }) => Number(k.data_points[0].x) > 0.01)
      expect(
        group.origin[0] + Number(leaving.data_points[0].x) - half,
      ).toBeGreaterThan(wall)
      expect(leaving.time).toBeLessThanOrEqual(0.1)
      const last = position[position.length - 1]
      expect(last.time).toBeCloseTo(0.5, 5)
      expect(Number(last.data_points[0].x)).toBeGreaterThan(8)
      expect(Number(rotation[rotation.length - 1].data_points[0].x)).not.toBe(0)
    }
  })

  it('ships the casing node and its tracks in the exported glb', () => {
    const glb = readGlb(weapon.glb)
    const nodeName = `${weapon.slug}_ejected_casing`
    const node = glb.json.nodes.find((entry: { name: string }) => entry.name === nodeName)
    expect(node).toBeDefined()
    expect(node.mesh).toBeDefined()
    const center = group.origin.map((value: number) => value * weapon.scale)
    node.translation.forEach((value: any, axis: string | number) =>
      expect(value).toBeCloseTo(center[axis], 4),
    )
    for (const clipName of weapon.glbClips) {
      const { times, values } = channelOutput(
        glb,
        clipName,
        nodeName,
        'translation',
      )
      expect(times.length).toBeGreaterThan(4)
      expect(values[0]).toBeCloseTo(center[0], 4)
      let farthest = -Infinity
      for (let i = 0; i < times.length; i += 1) {
        farthest = Math.max(farthest, values[i * 3] - center[0])
      }
      expect(farthest).toBeGreaterThan(0.4)
      const rotation = channelOutput(glb, clipName, nodeName, 'rotation')
      expect(rotation.times.length).toBe(times.length)
    }
  })
})
