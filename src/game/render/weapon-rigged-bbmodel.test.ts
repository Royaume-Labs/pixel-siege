import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  BB_UNITS_PER_METER,
  exportWeaponRiggedBbmodel,
  eulerDegToQuat,
  quatToEulerCandidates,
} from '../../../tools/weapons/export-weapon-rigged-bbmodel.ts'
import { exportWeaponRiggedGlb } from '../../../tools/weapons/export-weapon-rigged-glb.ts'
import {
  readGlbFile,
  readAccessor,
} from '../../../tools/weapons/character-rig-source.ts'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { BbModel, GlbJson } from './weapon-test-types.ts'
import type { Vec3 } from '../../../tools/character/glb-common.ts'

const SLUG = 'assault-rifle'
const SOURCE = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const MATERIALS = `tools/weapons/materials/${SLUG}.materials.json`
const CHARACTER_SOURCE =
  'public/assets/models/character/sources/character-base.bbmodel'

/** Parent lookup of the outliner: group or cube uuid -> owning group uuid. */
type OutlinerEntry =
  | string
  | {
      uuid: string
      name?: string
      origin?: number[]
      rotation?: number[]
      children?: OutlinerEntry[]
    }

function parentMap(model: { outliner: OutlinerEntry[] }) {
  const parentOf = new Map<string, string | null>()
  const walk = (
    entries: OutlinerEntry[] | undefined,
    parent: string | null,
  ) => {
    for (const entry of entries ?? []) {
      const key = typeof entry === 'string' ? entry : entry.uuid
      parentOf.set(key, parent)
      if (typeof entry === 'object') walk(entry.children, entry.uuid)
    }
  }
  walk(model.outliner, null)
  return parentOf
}

function restDisplayPoint(
  model: {
    groups: { uuid: string; origin?: number[]; rotation?: number[] }[]
  },
  parentOf: Map<string, string | null>,
  cubeUuid: string,
  point: number[],
) {
  const groupsByUuid = new Map(model.groups.map((group) => [group.uuid, group]))
  // Blockbench: every group rotates its whole subtree about its own origin.
  let p = [...point]
  let current = parentOf.get(cubeUuid)
  while (current) {
    const group = groupsByUuid.get(current)!
    const [rx, ry, rz] = group.rotation ?? [0, 0, 0]
    const q = eulerDegToQuat([rx, ry, rz] as Vec3)
    const [x, y, z, w] = q
    const r = [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ]
    const origin = group.origin!
    const rel = [0, 1, 2].map(
      (row) =>
        r[row][0] * (p[0] - origin[0]) +
        r[row][1] * (p[1] - origin[1]) +
        r[row][2] * (p[2] - origin[2]),
    )
    p = rel.map((value, axis) => value + origin[axis])
    current = parentOf.get(current)
  }
  return p
}

function bbox(points: number[][]) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const p of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], p[axis])
      max[axis] = Math.max(max[axis], p[axis])
    }
  }
  return { min, max }
}

describe('weapon rigged bbmodel companion', () => {
  const { model } = exportWeaponRiggedBbmodel({
    source: SOURCE,
    materials: MATERIALS,
  })
  const characterModel: BbModel = JSON.parse(
    readFileSync(CHARACTER_SOURCE, 'utf8'),
  )

  it('keeps the character skeleton and attaches the weapon under hand_right', () => {
    const characterNames = characterModel.groups.map((group) => group.name)
    const groupNames = new Set(model.groups.map((group) => group.name))
    for (const name of characterNames) expect(groupNames.has(name)).toBe(true)

    const hand = model.groups.find((group) => group.name === 'hand_right')
    const weapon = model.groups.find((group) => group.name === `${SLUG}-weapon`)
    expect(weapon).toBeDefined()
    expect(weapon!.rotation).toEqual([-90, 0, 0])
    const handEntry = (function find(
      entries: OutlinerEntry[] | undefined,
      uuid: string,
    ): Exclude<OutlinerEntry, string> | null {
      for (const entry of entries ?? []) {
        if (typeof entry !== 'object') continue
        if (entry.uuid === uuid) return entry
        const nested = find(entry.children, uuid)
        if (nested) return nested
      }
      return null
    })(model.outliner, hand!.uuid)
    expect(handEntry!.children).toContainEqual(
      expect.objectContaining({ uuid: weapon!.uuid }),
    )
  })

  it('references every group, cube and texture from the outliner', () => {
    const cubeUuids = new Set(model.elements.map((cube) => cube.uuid))
    const groupUuids = new Set(model.groups.map((group) => group.uuid))
    const seenCubes = new Set()
    const seenGroups = new Set()
    const walk = (entries: OutlinerEntry[] | undefined) => {
      for (const entry of entries ?? []) {
        if (typeof entry === 'string') {
          expect(cubeUuids.has(entry)).toBe(true)
          seenCubes.add(entry)
        } else {
          expect(groupUuids.has(entry.uuid)).toBe(true)
          seenGroups.add(entry.uuid)
          walk(entry.children)
        }
      }
    }
    walk(model.outliner)
    expect(seenGroups.size).toBe(model.groups.length)
    expect(seenCubes.size).toBe(model.elements.length)
    for (const cube of model.elements) {
      for (const face of Object.values(cube.faces ?? {})) {
        if (face!.texture === null || face!.texture === undefined) continue
        expect(face!.texture).toBeGreaterThanOrEqual(0)
        expect(face!.texture).toBeLessThan(model.textures.length)
      }
    }
  })

  it('keeps group data out of the outliner entries', () => {
    // Blockbench applies `entry` data over the group template on load, so an
    // outliner entry must not carry an origin, rotation or name of its own:
    // they are only valid in `model.groups`, scaled with the project.
    const walk = (entries: OutlinerEntry[] | undefined) => {
      for (const entry of entries ?? []) {
        if (typeof entry === 'string') continue
        expect(entry.origin).toBeUndefined()
        expect(entry.rotation).toBeUndefined()
        expect(entry.name).toBeUndefined()
        walk(entry.children)
      }
    }
    walk(model.outliner)
  })

  it('places the rest pose weapon cubes where the rigged glb idle hold does', () => {
    const glb = exportWeaponRiggedGlb({
      source: SOURCE,
      materials: MATERIALS,
    })
    const dir = mkdtempSync(join(tmpdir(), 'rigged-'))
    const path = join(dir, `${SLUG}.glb`)
    writeFileSync(path, glb.glb)
    const parsed = readGlbFile(path)
    // The exporter writes scenes and mesh references the reader type omits.
    const json = parsed.json as Omit<typeof parsed.json, 'animations'> &
      Pick<GlbJson, 'scenes' | 'nodes' | 'animations'>

    // The Blockbench project opens in the High Ready hold, so the reference is
    // the glTF pose of `tp_idle` at t = 0, not the bare bind pose.
    const idle = json.animations!.find(
      (animation) => animation.name === 'tp_idle',
    )
    expect(idle).toBeDefined()
    const poseOf = new Map()
    for (const channel of idle!.channels) {
      const sampler = idle!.samplers[channel.sampler]
      const times = readAccessor(parsed, sampler.input)
      expect(times[0]).toBeCloseTo(0, 6)
      const values = readAccessor(parsed, sampler.output)
      const width = channel.target.path === 'rotation' ? 4 : 3
      const pose = poseOf.get(channel.target.node) ?? {}
      pose[channel.target.path] = Array.from(values.slice(0, width))
      poseOf.set(channel.target.node, pose)
    }

    // World matrices of the glTF nodes posed by `tp_idle` at t = 0.
    const worldOf = new Map()
    const identity = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]
    const multiply = (a: number[][], b: number[][]) =>
      a.map((row) =>
        [0, 1, 2, 3].map((j) =>
          [0, 1, 2, 3].reduce((sum, k) => sum + row[k] * b[k][j], 0),
        ),
      )
    const visit = (index: number, parent: number[][]) => {
      const node = { ...json.nodes[index], ...(poseOf.get(index) ?? {}) }
      const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1]
      const [tx, ty, tz] = node.translation ?? [0, 0, 0]
      const r = [
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
      ]
      const local = [
        [...r[0], tx],
        [...r[1], ty],
        [...r[2], tz],
        [0, 0, 0, 1],
      ]
      const world = multiply(parent, local)
      worldOf.set(index, world)
      for (const child of node.children ?? []) visit(child, world)
    }
    visit(json.scenes[0].nodes[0], identity)

    const glbPoints = []
    for (let index = 0; index < json.nodes.length; index += 1) {
      const node = json.nodes[index]
      if (node.mesh === undefined) continue
      if (!node.name.startsWith(SLUG)) continue
      const world = worldOf.get(index)
      for (const primitive of json.meshes[node.mesh].primitives) {
        const positions = readAccessor(parsed, primitive.attributes.POSITION)
        for (let i = 0; i < positions.length; i += 3) {
          const v = [positions[i], positions[i + 1], positions[i + 2], 1]
          glbPoints.push(
            [0, 1, 2].map(
              (row) =>
                world[row][0] * v[0] +
                world[row][1] * v[1] +
                world[row][2] * v[2] +
                world[row][3],
            ),
          )
        }
      }
    }

    // Weapon cubes of the bbmodel: every cube whose owning group sits below
    // the weapon root.
    const parentOf = parentMap(model)
    const inWeaponTree = (uuid: string) => {
      let current = parentOf.get(uuid)
      while (current) {
        const group = model.groups.find((g) => g.uuid === current)
        if (group!.name === `${SLUG}-weapon`) return true
        current = parentOf.get(current)
      }
      return false
    }
    const bbPoints = []
    for (const cube of model.elements) {
      if (!inWeaponTree(cube.uuid)) continue
      for (const x of [cube.from[0], cube.to[0]]) {
        for (const y of [cube.from[1], cube.to[1]]) {
          for (const z of [cube.from[2], cube.to[2]]) {
            bbPoints.push(
              restDisplayPoint(model, parentOf, cube.uuid, [x, y, z]).map(
                (value) => value / BB_UNITS_PER_METER,
              ),
            )
          }
        }
      }
    }

    const a = bbox(bbPoints)
    const b = bbox(glbPoints)
    for (let axis = 0; axis < 3; axis += 1) {
      expect(a.min[axis]).toBeCloseTo(b.min[axis], 4)
      expect(a.max[axis]).toBeCloseTo(b.max[axis], 4)
    }
  })

  it('opens in the High Ready hold and rebases the clips on it', () => {
    // The rest pose is the first frame of `tp_idle`: arms raised, weapon held
    // high in front of the chest instead of the arms-down bind pose.
    for (const name of ['arm_upper_right', 'arm_lower_right', 'hand_right']) {
      const group = model.groups.find((candidate) => candidate.name === name)
      expect(group!.rotation!.some((value) => Math.abs(value) > 1)).toBe(true)
    }
    // `fp_idle` has its own viewmodel framing, so only `tp_idle` starts at rest.
    const idle = model.animations.find(
      (animation) => animation.name === 'tp_idle',
    )
    for (const animator of Object.values(idle!.animators)) {
      for (const keyframe of animator.keyframes) {
        if (keyframe.time !== 0) continue
        expect(keyframe.data_points![0]).toEqual({ x: '0', y: '0', z: '0' })
      }
    }
    // The weapon itself stays under `hand_right` with its attachment rotation.
    const weapon = model.groups.find((group) => group.name === `${SLUG}-weapon`)
    expect(weapon!.rotation).toEqual([-90, 0, 0])
  })

  it('writes the 24 fp/tp clips with keyframes', () => {
    expect(model.animations).toHaveLength(24)
    const names = model.animations.map((animation) => animation.name)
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
      expect(names).toContain(`fp_${state}`)
      expect(names).toContain(`tp_${state}`)
    }
    for (const animation of model.animations) {
      expect(animation.length).toBeGreaterThan(0)
      for (const animator of Object.values(animation.animators)) {
        expect(animator.type).toBe('bone')
        expect(animator.keyframes.length).toBeGreaterThan(0)
        for (const keyframe of animator.keyframes) {
          expect(keyframe.time).toBeGreaterThanOrEqual(0)
          expect(keyframe.time).toBeLessThanOrEqual(animation.length + 1e-6)
        }
      }
    }
  })

  it('writes the project in Blockbench units so it is not tiny on open', () => {
    // 16 units per metre: a 1.78 m character is ~28.5 units tall, like a
    // Minecraft player (32 units) instead of 1.78 units in a 16-unit grid.
    const ys = model.elements.flatMap((cube) =>
      cube.from && cube.to ? [cube.from[1], cube.to[1]] : [],
    )
    expect(Math.max(...ys)).toBeCloseTo(1.78 * BB_UNITS_PER_METER, 1)
    const hips = model.groups.find((group) => group.name === 'hips')
    expect(hips!.origin).toEqual([0, 0.95 * BB_UNITS_PER_METER, 0])
    const weapon = model.groups.find((group) => group.name === `${SLUG}-weapon`)
    // Rotation stays in degrees, untouched by the unit change.
    expect(weapon!.rotation).toEqual([-90, 0, 0])

    const metres = exportWeaponRiggedBbmodel({
      source: SOURCE,
      materials: MATERIALS,
      units: 1,
    }).model
    for (let i = 0; i < model.groups.length; i += 1) {
      const scaled = model.groups[i].origin
      const raw = metres.groups[i].origin
      for (let axis = 0; axis < 3; axis += 1) {
        expect(scaled![axis]).toBeCloseTo(raw![axis] * BB_UNITS_PER_METER, 4)
      }
    }
    for (let i = 0; i < model.animations.length; i += 1) {
      const scaledClip = model.animations[i]
      const rawClip = metres.animations[i]
      for (const name of Object.keys(scaledClip.animators)) {
        const animator = scaledClip.animators[name]
        const rawAnimator = rawClip.animators[name]
        expect(animator.keyframes.length).toBe(rawAnimator.keyframes.length)
        for (let k = 0; k < animator.keyframes.length; k += 1) {
          const a = animator.keyframes[k]
          const b = rawAnimator.keyframes[k]
          const factor = a.channel === 'position' ? BB_UNITS_PER_METER : 1
          for (const axis of ['x', 'y', 'z'] as const) {
            expect(Number(a.data_points![0][axis])).toBeCloseTo(
              Number(b.data_points![0][axis]) * factor,
              factor === 1 ? 2 : 1,
            )
          }
        }
      }
    }
  })

  it('round-trips Euler degrees through the Blockbench ZYX convention', () => {
    for (const angles of [
      [0, 0, 0],
      [30, -45, 60],
      [-120, 15, -75],
      [179, 0, 179],
      [-14.96, 2.29, 17.32],
    ]) {
      const quat = eulerDegToQuat(angles as Vec3)
      const norm = (d: number) => (((d % 360) + 540) % 360) - 180
      const error = Math.min(
        ...quatToEulerCandidates(quat).map((candidate) =>
          Math.max(
            ...[0, 1, 2].map((i) => Math.abs(norm(candidate[i] - angles[i]))),
          ),
        ),
      )
      expect(error).toBeLessThan(1e-6)
    }
  })
})
