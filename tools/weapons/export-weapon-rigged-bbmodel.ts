#!/usr/bin/env node
/**
 * Companion of `export-weapon-rigged-glb.ts`: write the Blockbench project
 * (`.bbmodel`) of a weapon rigged on the character skeleton, so the exported
 * `.glb` can be inspected and the poses validated in Blockbench.
 *
 * The project merges:
 *
 * - the frozen 78-bone skeleton of `character-base.bbmodel` (same names,
 *   hierarchy, origins and rest pose as `character-base.glb`) and its cubes, so
 *   the shouldering, the sight alignment and the hand placement can be judged
 *   against the body;
 * - the weapon groups and cubes of the weapon source, scaled by `WEAPON_SCALE`
 *   and attached under `hand_right` with the same translation and rotation as
 *   the exported weapon node;
 * - the 24 `fp_*` / `tp_*` clips of the rigged export, keyed on the character
 *   bones (arms, hands, fingers) and on the weapon part groups (bolt,
 *   magazine, charging handle, trigger, sights).
 *
 * Unlike the `.glb`, which only embeds the `arms` and `hands` region meshes,
 * the whole character body is kept in the `.bbmodel` for pose readability.
 *
 * Usage:
 *   node tools/weapons/export-weapon-rigged-bbmodel.ts \
 *     --source public/assets/models/weapons/sources/assault-rifle.bbmodel \
 *     --materials tools/weapons/materials/assault-rifle.materials.json \
 *     --output public/assets/models/weapons/sources/assault-rifle-rigged.bbmodel
 */

import { pathToFileURL } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import {
  loadCharacterRig,
  CHARACTER_BASE_PATH,
} from './character-rig-source.ts'
import { buildWeaponRigClips } from './weapon-rig-animations.ts'
import {
  WEAPON_SCALE,
  buildWeapon,
  handAttachment,
  readAtlas,
} from './export-weapon-rigged-glb.ts'
import type { MaterialRules, WeaponModel } from './export-weapon-rigged-glb.ts'
import type { Clip } from './weapon-rig-animations.ts'
import type {
  BbAnimator,
  BbCube,
  BbGroup,
  BbModel,
  Quat,
  Vec3,
} from '../character/glb-common.ts'

type Entry = string | { uuid: string; isOpen?: boolean; children?: Entry[] }
type ObjectEntry = Exclude<Entry, string>

/** The character `.bbmodel` read by the merge. */
type CharacterModel = BbModel & {
  meta?: { format_version?: string; model_format?: string }
  textures: NonNullable<BbModel['textures']>
}

export interface RiggedBbmodelOptions {
  source: string
  materials: string
  output?: string | null
  atlas?: string
  character?: string
  characterSource?: string
  scale?: number
  units?: number
}

export const CHARACTER_SOURCE_PATH =
  'public/assets/models/character/sources/character-base.bbmodel'

/**
 * Blockbench model units per metre. The rig is authored in metres (1 unit =
 * 1 m, as in `character-base.glb`), but Blockbench's viewport and grid are
 * calibrated on 16 units per block (a Minecraft player is 32 units tall), so a
 * 1.8 unit character looks tiny and the grid snaps to nothing useful. Writing
 * the project at 16 units per metre (1 unit = 6.25 cm) keeps the shapes
 * identical while making it editable at the usual scale.
 */
export const BB_UNITS_PER_METER = 16

/**
 * Clip whose first frame becomes the Blockbench rest pose: `tp_idle` holds the
 * weapon in High Ready, so opening the project shows the proper stand-by hold.
 */
export const REST_POSE_CLIP = 'tp_idle'

const DEG = Math.PI / 180
const RAD = 180 / Math.PI

function round(value: number, digits = 5) {
  const f = 10 ** digits
  const r = Math.round(value * f) / f
  return Object.is(r, -0) ? 0 : r
}

const fmt = (value: number) => String(Number(round(value, 4)))

function parseArgs(argv: string[]) {
  const args: Record<string, string | undefined> = {}
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i]!
    if (!key.startsWith('--')) continue
    args[key.slice(2)] = argv[i + 1]
    i += 1
  }
  return args
}

// ---------------------------------------------------------------------------
// Quaternion helpers (glTF [x, y, z, w])
// ---------------------------------------------------------------------------

/** Quaternion from Blockbench bone Euler degrees (ZYX order: Rz * Ry * Rx). */
function eulerDegToQuat([rx, ry, rz]: Vec3): Quat {
  const cx = Math.cos(rx * DEG * 0.5)
  const sx = Math.sin(rx * DEG * 0.5)
  const cy = Math.cos(ry * DEG * 0.5)
  const sy = Math.sin(ry * DEG * 0.5)
  const cz = Math.cos(rz * DEG * 0.5)
  const sz = Math.sin(rz * DEG * 0.5)
  return [
    cz * cy * sx - sz * sy * cx,
    cz * sy * cx + sz * cy * sx,
    sz * cy * cx - cz * sy * sx,
    cz * cy * cx + sz * sy * sx,
  ]
}

/** Both Euler solutions of a quaternion under the ZYX convention. */
function quatToEulerCandidates([x, y, z, w]: Quat): [Vec3, Vec3] {
  const m11 = 1 - 2 * (y * y + z * z)
  const m21 = 2 * (x * y + z * w)
  const m22 = 1 - 2 * (x * x + z * z)
  const m23 = 2 * (y * z - x * w)
  const m31 = 2 * (x * z - y * w)
  const m32 = 2 * (y * z + x * w)
  const m33 = 1 - 2 * (x * x + y * y)
  const clamped = Math.min(1, Math.max(-1, -m31))
  const ry = Math.asin(clamped)
  if (Math.abs(Math.cos(ry)) < 1e-6) {
    // Gimbal lock: fold the roll into the pitch.
    const rx = Math.atan2(-m23, m22) * RAD
    return [
      [rx, ry * RAD, 0],
      [rx + 180, (Math.sign(ry) * Math.PI - ry) * RAD, 180],
    ]
  }
  const rx = Math.atan2(m32, m33) * RAD
  const rz = Math.atan2(m21, m11) * RAD
  return [
    [rx, ry * RAD, rz],
    [rx + 180, 180 - ry * RAD, rz + 180],
  ]
}

/** Nearest angle to `reference`: unwraps the 360 degree period. */
function unwrapAngle(angle: number, reference: number | null) {
  if (reference === null) return angle
  let diff = (angle - reference) % 360
  if (diff > 180) diff -= 360
  if (diff < -180) diff += 360
  return reference + diff
}

/** Unwrap a full Euler solution against the previous keyframe. */
function unwrapEuler([rx, ry, rz]: Vec3, previous: Vec3 | null): Vec3 {
  if (!previous) return [rx, ry, rz]
  return [
    unwrapAngle(rx, previous[0]),
    unwrapAngle(ry, previous[1]),
    unwrapAngle(rz, previous[2]),
  ]
}

/**
 * Pick, keyframe by keyframe, the Euler solution that moves the least.
 * `seed` is the previous rotation to stay close to (the bone rest rotation).
 */
function quatsToEulerTrack(quats: Quat[], seed: Vec3 | null = null) {
  const out: Vec3[] = []
  let previous = seed
  for (const quat of quats) {
    const candidates = quatToEulerCandidates(quat).map((candidate) =>
      unwrapEuler(candidate, previous),
    )
    let best = candidates[0]!
    if (previous) {
      const reference = previous
      const cost = (euler: Vec3) =>
        Math.abs(euler[0] - reference[0]) +
        Math.abs(euler[1] - reference[1]) +
        Math.abs(euler[2] - reference[2])
      if (cost(candidates[1]!) < cost(candidates[0]!)) best = candidates[1]!
      previous = best
    } else {
      previous = best
    }
    out.push(best)
  }
  return out
}

// ---------------------------------------------------------------------------
// Weapon bbmodel merge
// ---------------------------------------------------------------------------

/** Node name of a weapon group, as written by the rigged glTF exporter. */
function weaponNodeName(group: BbGroup, slug: string, rootUuid: string) {
  return group.uuid === rootUuid ? `${slug}-weapon` : `${slug}_${group.name}`
}

function mergeWeapon({
  weaponModel,
  slug,
  attachment,
  attachPos,
  scale,
}: {
  weaponModel: WeaponModel
  slug: string
  attachment: { quaternion: Quat }
  attachPos: number[]
  scale: number
}) {
  const rootGroup = weaponModel.groups.find((group) => group.name === slug)
  if (!rootGroup) {
    throw new Error(`The bbmodel has no root group named "${slug}"`)
  }
  const rootOrigin = rootGroup.origin ?? [0, 0, 0]
  const rootEuler = quatsToEulerTrack([attachment.quaternion])[0]!.map((v) =>
    round(v, 4),
  ) as Vec3

  /** Weapon position (Blockbench units) to merged model metres. */
  const toPoint = (point: Vec3) =>
    point.map((value, axis) =>
      round(attachPos[axis]! + scale * (value - rootOrigin[axis]!), 6),
    ) as Vec3

  const groupByUuid = new Map(weaponModel.groups.map((g) => [g.uuid, g]))
  const nodeNameByUuid = new Map(
    weaponModel.groups.map((group) => [
      group.uuid,
      weaponNodeName(group, slug, rootGroup.uuid),
    ]),
  )

  const mergeGroup = (group: BbGroup) => {
    const copy = structuredClone(group)
    copy.name = nodeNameByUuid.get(group.uuid)!
    copy.origin = toPoint(group.origin ?? [0, 0, 0])
    copy.rotation = group.uuid === rootGroup.uuid ? rootEuler : [0, 0, 0]
    return copy
  }

  const groups = weaponModel.groups.map(mergeGroup)

  // Outliner entries only link groups together: the group data (name, origin,
  // rotation) lives in `model.groups`. Copying it into the entries duplicates
  // it, and Blockbench re-applies it on load (`obj.extend(item)`), so a stale
  // copy (e.g. origins still in metres after the unit scaling) would override
  // the scaled group origin and the weapon would rotate around the wrong
  // pivot.
  const mergeEntry = (entry: Entry): Entry => {
    if (typeof entry === 'string') return entry
    const group = groupByUuid.get(entry.uuid)
    return {
      uuid: entry.uuid,
      isOpen: Boolean(entry.isOpen),
      children: (entry.children ?? []).map((child) =>
        group ? mergeEntry(child) : structuredClone(child),
      ),
    }
  }

  const weaponOutliner = (weaponModel.outliner as Entry[]).map(mergeEntry)

  const elements = weaponModel.elements.map((cube) => {
    const copy = structuredClone(cube)
    if (cube.from) copy.from = toPoint(cube.from)
    if (cube.to) copy.to = toPoint(cube.to)
    copy.origin = [0, 0, 0]
    return copy
  })

  return { groups, outliner: weaponOutliner, elements, nodeNameByUuid }
}

// ---------------------------------------------------------------------------
// Animation tracks
// ---------------------------------------------------------------------------

/** Indices of keyframes that are not duplicates of both neighbours. */
function thinTrack<T>(
  entries: { time: number; value: T }[],
  same: (a: T, b: T) => boolean,
) {
  const keep = entries.map(() => false)
  for (let i = 0; i < entries.length; i += 1) {
    if (i === 0 || i === entries.length - 1) {
      keep[i] = true
      continue
    }
    if (
      !same(entries[i]!.value, entries[i - 1]!.value) ||
      !same(entries[i]!.value, entries[i + 1]!.value)
    ) {
      keep[i] = true
    }
  }
  return entries.filter((_, index) => keep[index])
}

const sameVector = (a: number[], b: number[]) =>
  a.every((value, index) => Math.abs(value - b[index]!) < 1e-4)

function rotationKeyframes(
  times: number[],
  quats: Quat[],
  rest: Vec3 = [0, 0, 0],
) {
  const eulers = quatsToEulerTrack(quats, rest)
  // Blockbench adds bone rotation keyframes on top of the bone rest rotation
  // (`bone.rotation += keyframe` in `BoneAnimator.displayRotation`), so a clip
  // carrying absolute local rotations has to be rebased on the rest pose.
  const entries = times.map((time, index) => ({
    time: round(time, 4),
    value: eulers[index]!.map((value, axis) => value - rest[axis]!),
  }))
  return thinTrack(entries, sameVector).map(({ time, value }) => ({
    channel: 'rotation',
    data_points: [{ x: fmt(value[0]!), y: fmt(value[1]!), z: fmt(value[2]!) }],
    uuid: randomUUID(),
    time,
    color: -1,
    interpolation: 'linear',
    type: 'rotation',
  }))
}

function positionKeyframes(times: number[], vectors: number[][], units = 1) {
  const entries = times.map((time, index) => ({
    time: round(time, 4),
    value: vectors[index]!,
  }))
  return thinTrack(entries, sameVector).map(({ time, value }) => ({
    channel: 'position',
    data_points: [
      {
        x: fmt(value[0]! * units),
        y: fmt(value[1]! * units),
        z: fmt(value[2]! * units),
      },
    ],
    uuid: randomUUID(),
    time,
    color: -1,
    interpolation: 'linear',
    type: 'position',
  }))
}

/**
 * Blockbench rest rotations taken from the first frame of `clip`: every bone
 * rotated by the clip gets that rotation as its rest pose, so the project
 * opens directly in the idle hold instead of the bind pose with the arms down.
 * Of the two Euler solutions, the smallest one is kept so the field stays
 * readable in Blockbench.
 */
function restEulerFromClip(clip: Clip | undefined) {
  const rest = new Map<string, Vec3>()
  if (!clip) return rest
  for (const channel of clip.channels) {
    if (channel.path !== 'rotation') continue
    const quat: Quat = [
      channel.values[0]!,
      channel.values[1]!,
      channel.values[2]!,
      channel.values[3]!,
    ]
    const [first, second] = quatToEulerCandidates(quat)
    const cost = (euler: Vec3) =>
      Math.abs(euler[0]) + Math.abs(euler[1]) + Math.abs(euler[2])
    const best = cost(first) <= cost(second) ? first : second
    rest.set(channel.node, best.map((value) => round(value, 4)) as Vec3)
  }
  return rest
}

function buildAnimations({
  clips,
  uuidByName,
  restLocalByName,
  restEulerByName = new Map(),
  units = 1,
}: {
  clips: Clip[]
  uuidByName: Map<string, string>
  restLocalByName: Map<string, number[]>
  restEulerByName?: Map<string, Vec3>
  units?: number
}) {
  return clips.map((clip) => {
    const animators: Record<
      string,
      BbAnimator & {
        rotation_global: boolean
        quaternion_interpolation: boolean
        keyframes: object[]
      }
    > = {}
    for (const channel of clip.channels) {
      const uuid = uuidByName.get(channel.node)
      if (!uuid) {
        throw new Error(
          `Clip ${clip.name} targets unknown bone "${channel.node}"`,
        )
      }
      const animator = (animators[uuid] ??= {
        name: channel.node,
        type: 'bone',
        rotation_global: false,
        quaternion_interpolation: false,
        keyframes: [],
      })
      const times = [...channel.times]
      if (channel.path === 'rotation') {
        const quats: Quat[] = []
        for (let i = 0; i < channel.values.length; i += 4) {
          quats.push([
            channel.values[i]!,
            channel.values[i + 1]!,
            channel.values[i + 2]!,
            channel.values[i + 3]!,
          ])
        }
        animator.keyframes.push(
          ...rotationKeyframes(
            times,
            quats,
            restEulerByName.get(channel.node) ?? [0, 0, 0],
          ),
        )
      } else if (channel.path === 'translation') {
        const rest = restLocalByName.get(channel.node) ?? [0, 0, 0]
        const vectors: number[][] = []
        for (let i = 0; i < channel.values.length; i += 3) {
          const value = [
            channel.values[i]!,
            channel.values[i + 1]!,
            channel.values[i + 2]!,
          ]
          // Blockbench bone position keyframes are offsets from the rest
          // origin; glTF clips carry absolute local translations unless the
          // channel is flagged as relative.
          vectors.push(
            channel.relative
              ? value
              : value.map((component, axis) => component - rest[axis]!),
          )
        }
        animator.keyframes.push(...positionKeyframes(times, vectors, units))
      }
    }
    return {
      uuid: randomUUID(),
      name: clip.name,
      loop: clip.loop ? 'loop' : 'once',
      override: false,
      length: clip.length,
      snapping: 24,
      selected: false,
      group_name: '',
      scope: 0,
      anim_time_update: '',
      blend_weight: '',
      start_delay: '',
      loop_delay: '',
      animators,
    }
  })
}

// ---------------------------------------------------------------------------
// Model unit conversion
// ---------------------------------------------------------------------------

/** Multiply every spatial value of the project (origins, cubes) by `units`. */
function scaleProjectGeometry(
  model: { groups: BbGroup[]; elements: BbCube[] },
  units: number,
) {
  if (units === 1) return model
  const scalePoint = (point: Vec3) =>
    point.map((value) => round(value * units, 6)) as Vec3
  for (const group of model.groups) {
    if (group.origin) group.origin = scalePoint(group.origin)
  }
  for (const element of model.elements) {
    if (element.from) element.from = scalePoint(element.from)
    if (element.to) element.to = scalePoint(element.to)
    if (element.origin) element.origin = scalePoint(element.origin)
  }
  return model
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

/**
 * Write the Blockbench project of a weapon rigged on the character skeleton.
 */
export function exportWeaponRiggedBbmodel({
  source,
  materials,
  output,
  atlas,
  character = CHARACTER_BASE_PATH,
  characterSource = CHARACTER_SOURCE_PATH,
  scale = WEAPON_SCALE,
  units = BB_UNITS_PER_METER,
}: RiggedBbmodelOptions) {
  const weaponModel = JSON.parse(readFileSync(source, 'utf8')) as WeaponModel
  const rules = JSON.parse(readFileSync(materials, 'utf8')) as MaterialRules
  const characterModel = JSON.parse(
    readFileSync(characterSource, 'utf8'),
  ) as CharacterModel
  const slug = weaponModel.name ?? 'weapon'
  const atlasFile = readAtlas(weaponModel, atlas)
  const rig = loadCharacterRig(character)

  const weapon = buildWeapon(weaponModel, rules, atlasFile, { scale, slug })
  const attachment = handAttachment(weapon.anchors)
  const { clips, warnings } = buildWeaponRigClips({
    slug,
    rig,
    anchors: weapon.anchors,
    partClips: weapon.partClips,
  })

  const handOrigin = rig.restWorld.hand_right!
  const attachPos = handOrigin.map(
    (value, axis) => value + attachment.translation[axis]!,
  )

  // --- character side ------------------------------------------------------

  const characterGroups = characterModel.groups.map((group) =>
    structuredClone(group),
  )
  const outliner = structuredClone(characterModel.outliner) as Entry[]
  const handGroup = characterModel.groups.find(
    (group) => group.name === 'hand_right',
  )
  if (!handGroup) throw new Error('character-base.bbmodel has no hand_right')
  const handEntry = findOutlinerEntry(outliner, handGroup.uuid)
  if (!handEntry) {
    throw new Error(
      'hand_right has no outliner entry in character-base.bbmodel',
    )
  }

  const atlasTexture = structuredClone(weaponModel.textures[0])
  if (!atlasTexture) throw new Error('The weapon bbmodel has no texture')
  const atlasCopy = atlasTexture as typeof atlasTexture & { uuid?: string }
  atlasCopy.uuid = randomUUID()
  const characterTextures = characterModel.textures.map((texture) => {
    const copy: typeof texture & { uuid?: string } = structuredClone(texture)
    copy.uuid = randomUUID()
    return copy
  })
  const textureOffset = 1

  const characterElements = characterModel.elements
    .filter((element) => element.type !== 'mesh')
    .map((element) => {
      const copy = structuredClone(element)
      for (const face of Object.values(copy.faces ?? {})) {
        if (face && face.texture !== undefined && face.texture !== null) {
          face.texture += textureOffset
        }
      }
      return copy
    })

  // --- weapon side ---------------------------------------------------------

  const weaponMerged = mergeWeapon({
    weaponModel,
    slug,
    attachment,
    attachPos,
    scale,
  })

  handEntry.children!.push(...weaponMerged.outliner)

  const groups = [...characterGroups, ...weaponMerged.groups]
  const elements = [...characterElements, ...weaponMerged.elements]
  const textures = [atlasTexture, ...characterTextures]

  // --- animations ----------------------------------------------------------

  const uuidByName = new Map(groups.map((group) => [group.name, group.uuid]))
  const groupByUuid = new Map(groups.map((group) => [group.uuid, group]))
  const parentOf = new Map<string, string | null>()
  const visitOutliner = (
    entries: Entry[] | undefined,
    parentUuid: string | null,
  ) => {
    for (const entry of entries ?? []) {
      if (typeof entry === 'string') continue
      if (groupByUuid.has(entry.uuid)) {
        parentOf.set(entry.uuid, parentUuid)
        visitOutliner(entry.children, entry.uuid)
      } else {
        visitOutliner(entry.children, parentUuid)
      }
    }
  }
  visitOutliner(outliner, null)
  // Rest local translation of every node, in the same space as the glTF
  // nodes: the offset from the parent origin.
  const restLocalByName = new Map<string, number[]>()
  for (const node of weapon.nodes) {
    restLocalByName.set(node.name, node.translation)
  }
  for (const group of characterGroups) {
    const origin = group.origin ?? [0, 0, 0]
    const parent = groupByUuid.get(parentOf.get(group.uuid)!)
    const parentOrigin = parent?.origin ?? [0, 0, 0]
    restLocalByName.set(
      group.name,
      origin.map((value, axis) => value - parentOrigin[axis]!),
    )
  }

  const restEulerByName = restEulerFromClip(
    clips.find((clip) => clip.name === REST_POSE_CLIP) ?? clips[0],
  )
  for (const group of groups) {
    const rest = restEulerByName.get(group.name)
    if (rest) group.rotation = [...rest]
  }

  const animations = buildAnimations({
    clips,
    uuidByName,
    restLocalByName,
    restEulerByName,
    units,
  })

  // --- assemble ------------------------------------------------------------

  const model = {
    meta: {
      format_version: characterModel.meta?.format_version ?? '5.0',
      model_format: characterModel.meta?.model_format ?? 'free',
      box_uv: false,
    },
    name: `${slug}-rigged`,
    model_identifier: `${slug}-rigged`,
    visible_box: [1, 1, 0],
    variable_placeholders: '',
    multi_file_ruleset: false,
    variable_placeholder_buttons: [],
    timeline_setups: [],
    unhandled_root_fields: {},
    resolution: { width: 256, height: 256 },
    elements,
    groups,
    outliner,
    textures,
    animations,
  }
  scaleProjectGeometry(model, units)
  const json = JSON.stringify(model)
  if (output) writeFileSync(output, json)
  return { model, warnings, bytes: json.length }
}

/** Outliner entry (nested) carrying a group uuid. */
function findOutlinerEntry(
  entries: Entry[] | undefined,
  uuid: string,
): ObjectEntry | null {
  for (const entry of entries ?? []) {
    if (typeof entry !== 'object') continue
    if (entry.uuid === uuid) return entry
    const nested = findOutlinerEntry(entry.children, uuid)
    if (nested) return nested
  }
  return null
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (invokedDirectly) {
  const args = parseArgs(process.argv.slice(2))
  if (!args.source || !args.materials || !args.output) {
    console.error(
      'Usage: node tools/weapons/export-weapon-rigged-bbmodel.ts --source <weapon.bbmodel> --materials <weapon.materials.json> --output <rigged.bbmodel> [--atlas <atlas.png>] [--character <character-base.glb>] [--character-source <character-base.bbmodel>] [--units <blockbench units per metre, default 16>]',
    )
    process.exit(1)
  }
  const units = args.units ? Number(args.units) : BB_UNITS_PER_METER
  const result = exportWeaponRiggedBbmodel({
    source: args.source,
    materials: args.materials,
    output: args.output,
    atlas: args.atlas,
    character: args.character ?? CHARACTER_BASE_PATH,
    characterSource: args['character-source'] ?? CHARACTER_SOURCE_PATH,
    units,
  })
  for (const warning of result.warnings) console.warn(`warning: ${warning}`)
  console.log(
    JSON.stringify(
      {
        output: args.output,
        bones: result.model.groups.length,
        cubes: result.model.elements.length,
        textures: result.model.textures.length,
        animations: result.model.animations.length,
        unitsPerMeter: units,
        bytes: result.bytes,
        warnings: result.warnings.length,
      },
      null,
      2,
    ),
  )
}

// Exported for the round-trip test.
export { eulerDegToQuat, quatToEulerCandidates }
