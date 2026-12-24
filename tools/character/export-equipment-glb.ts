#!/usr/bin/env node
/**
 * Export a Blockbench equipment source (`.bbmodel`) to a self-contained
 * static `.glb` ready for `ModelLoader`.
 *
 * The Blockbench project stays the source of truth: geometry, face UVs and
 * textures are read from the `.bbmodel` and compiled into a glTF binary. The
 * source holds one attachment group named after its mount bone on the
 * `character-base` rig (`attach_head`, `attach_vest`, ...); its origin is the
 * mount position in character space. The exported scene mirrors that:
 *
 *   <slug> (root, extras.attachPoint)
 *     └─ attach_head (translation = mount world origin)
 *          └─ <slug>-mesh (vertices relative to the mount)
 *
 * Attaching the `<slug>` or the mount node to the bone of the same name on an
 * instantiated `CharacterRig` therefore lands the asset at its modelled place.
 * Paired or articulated assets hold several top-level groups, each named after
 * the mount or rig bone it follows (`extras.attachPoints` lists them); a nested group
 * becomes a child node, so a moving part keeps its own pivot.
 *
 * Usage:
 *   node tools/character/export-equipment-glb.ts <source.bbmodel> <output.glb>
 */

import { readFileSync, writeFileSync } from 'node:fs'
import {
  FACE_NORMALS,
  GlbBuilder,
  cross,
  createTextureMaterials,
  eulerDegToQuat,
  faceCorners,
  faceUvQuad,
  normalize,
  packGlb,
  sub,
} from './glb-common.ts'
import type {
  BbCube,
  BbGroup,
  BbModel,
  BbOutlinerEntry,
  FaceDirection,
  GltfAnimation,
  GltfDocument,
  GltfMesh,
  GltfNode,
  GltfPrimitive,
  Vec2,
  Vec3,
} from './glb-common.ts'

interface EquipmentGroup {
  bone: BbGroup
  parent: EquipmentGroup | null
  cubes: BbCube[]
}

interface StaticFace {
  corners: number[][]
  normal: number[]
  uvs: Vec2[]
}

interface Bucket {
  material: number
  faces: StaticFace[]
}

/**
 * Version of the exported rig contract the equipment targets, mirrored from
 * `character-base.glb` (`asset.extras.rigVersion`).
 */
const RIG_VERSION = 1

/** Top-level group names: rig mounts, or rig bones for clothing segments. */
const RIG_TARGET =
  /^(attach_|(hips|spine|chest|neck|head)$|(shoulder|arm_upper|arm_lower|hand|leg_upper|leg_lower|foot|toe|f_[a-z]+_[1-3]|thumb_[1-3])_(left|right)$)/

function parseEquipment(model: BbModel) {
  const groupsByUuid = new Map((model.groups ?? []).map((g) => [g.uuid, g]))
  const cubesByUuid = new Map(
    (model.elements ?? [])
      .filter((el) => el.type !== 'mesh')
      .map((el) => [el.uuid, el]),
  )

  const groups: EquipmentGroup[] = []
  const visit = (
    entries: BbOutlinerEntry[] | undefined,
    parent: EquipmentGroup | null,
  ) => {
    for (const entry of entries ?? []) {
      const uuid = typeof entry === 'string' ? entry : entry.uuid
      if (groupsByUuid.has(uuid)) {
        const group: EquipmentGroup = {
          bone: groupsByUuid.get(uuid)!,
          parent,
          cubes: [],
        }
        groups.push(group)
        if (typeof entry !== 'string') visit(entry.children, group)
      } else if (cubesByUuid.has(uuid)) {
        if (!parent) {
          throw new Error(
            `Cube "${cubesByUuid.get(uuid)!.name}" is not inside the attachment group`,
          )
        }
        parent.cubes.push(cubesByUuid.get(uuid)!)
      } else if (typeof entry !== 'string') {
        visit(entry.children, parent)
      }
    }
  }
  visit(model.outliner, null)

  if (groups.length === 0) {
    throw new Error('An equipment source holds at least one attachment group')
  }
  for (const { bone, parent } of groups) {
    if (!parent && !RIG_TARGET.test(bone.name)) {
      throw new Error(
        `A top-level group of an equipment source must be a rig mount or bone, found "${bone.name}"`,
      )
    }
    if ((bone.rotation ?? [0, 0, 0]).some((v) => Math.abs(v) > 1e-9)) {
      throw new Error('Equipment groups must not carry a rotation')
    }
  }
  return groups
}

function buildModel(model: BbModel) {
  const groups = parseEquipment(model)
  const slug = model.model_identifier || model.name
  if (!slug) throw new Error('The source has no model name')
  const textures = model.textures ?? []
  const builder = new GlbBuilder()
  const { materials, images, glbTextures, samplers, materialForTexture } =
    createTextureMaterials(builder, textures)

  const bounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  }
  const nodes: GltfNode[] = [{ name: slug, children: [] }]
  const meshes: GltfMesh[] = []
  const nodeOf = new Map<EquipmentGroup, GltfNode>()
  const cubes: BbCube[] = []
  for (const group of groups) {
    const origin = group.bone.origin ?? [0, 0, 0]
    const parentOrigin = group.parent?.bone.origin ?? [0, 0, 0]
    const local = origin.map((v, i) => v - parentOrigin[i]!)
    const node: GltfNode & { children: number[] } = {
      name: group.bone.name,
      children: [],
    }
    node.extras = { attachPoint: group.bone.name }
    if (local.some((v) => Math.abs(v) > 1e-9)) node.translation = local
    const parentNode = group.parent ? nodeOf.get(group.parent)! : nodes[0]!
    parentNode.children!.push(nodes.length)
    nodes.push(node)
    nodeOf.set(group, node)
    if (group.cubes.length === 0) continue
    node.children.push(nodes.length)
    const suffix = groups.length > 1 ? `-${group.bone.name}` : ''
    nodes.push({ name: `${slug}${suffix}-mesh`, mesh: meshes.length })
    meshes.push({
      name: `${slug}${suffix}`,
      primitives: buildPrimitives(group.cubes, origin),
    })
    cubes.push(...group.cubes)
  }
  for (const node of nodes)
    if (node.children?.length === 0) delete node.children
  if (meshes.length === 0) {
    throw new Error(`Equipment "${slug}" has no textured face to export`)
  }

  const attachPoints = groups.filter((g) => !g.parent).map((g) => g.bone.name)
  const attachPoint = attachPoints[0]
  const extras: {
    rigVersion: number
    attachPoint: string | undefined
    attachPoints?: string[]
  } = { rigVersion: RIG_VERSION, attachPoint }
  if (attachPoints.length > 1) extras.attachPoints = attachPoints
  nodes[0]!.extras = { attachPoint }
  if (attachPoints.length > 1) nodes[0]!.extras.attachPoints = attachPoints

  function buildPrimitives(groupCubes: BbCube[], origin: Vec3) {
    // One primitive per material, all vertices relative to the group origin.
    const buckets = new Map<number, Bucket>()
    const ensureBucket = (materialIndex: number) => {
      if (!buckets.has(materialIndex)) {
        buckets.set(materialIndex, { material: materialIndex, faces: [] })
      }
      return buckets.get(materialIndex)!
    }

    for (const cube of groupCubes) {
      const [x0, y0, z0] = cube.from.map((v, i) => v - origin[i]!)
      const [x1, y1, z1] = cube.to.map((v, i) => v - origin[i]!)
      const min = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)]
      const max = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]
      for (let i = 0; i < 3; i++) {
        bounds.min[i] = Math.min(bounds.min[i], min[i])
        bounds.max[i] = Math.max(bounds.max[i], max[i])
      }
      for (const direction of Object.keys(cube.faces)) {
        const face = cube.faces[direction]
        if (!face || face.enabled === false) continue
        if (face.texture === undefined || face.texture === null) continue
        const texture = textures[face.texture]
        if (!texture) continue
        const materialIndex = materialForTexture(face.texture)
        const bucket = ensureBucket(materialIndex)
        const corners = faceCorners(direction, x0, y0, z0, x1, y1, z1)
        const normal = FACE_NORMALS[direction as FaceDirection]
        const winding = cross(
          sub(corners[3], corners[0]),
          sub(corners[2], corners[0]),
        )
        const dot =
          winding[0] * normal[0] +
          winding[1] * normal[1] +
          winding[2] * normal[2]
        if (dot <= 0)
          throw new Error(`Bad winding on ${cube.name}/${direction}`)
        bucket.faces.push({
          corners,
          normal: normalize(normal),
          uvs: faceUvQuad(face, texture),
        })
      }
    }

    const primitives: GltfPrimitive[] = []
    for (const bucket of buckets.values()) {
      const vertexCount = bucket.faces.length * 4
      if (vertexCount > 65535) {
        throw new Error(`Equipment "${slug}" exceeds the 16-bit vertex limit`)
      }
      const positions = new Float32Array(vertexCount * 3)
      const normals = new Float32Array(vertexCount * 3)
      const texcoords = new Float32Array(vertexCount * 2)
      const indices = new Uint16Array(bucket.faces.length * 6)
      let vertex = 0
      let index = 0
      for (const face of bucket.faces) {
        const base = vertex
        for (let i = 0; i < 4; i++) {
          positions.set(face.corners[i], vertex * 3)
          normals.set(face.normal, vertex * 3)
          texcoords.set(face.uvs[i], vertex * 2)
          vertex++
        }
        // CCW order seen from outside: TL, BL, BR, TR.
        indices.set([base, base + 3, base + 2, base, base + 2, base + 1], index)
        index += 6
      }
      const positionAccessor = builder.addAccessor(positions, {
        componentType: 5126,
        type: 'VEC3',
        count: vertexCount,
        min: [
          Math.min(...positions.filter((_, i) => i % 3 === 0)),
          Math.min(...positions.filter((_, i) => i % 3 === 1)),
          Math.min(...positions.filter((_, i) => i % 3 === 2)),
        ],
        max: [
          Math.max(...positions.filter((_, i) => i % 3 === 0)),
          Math.max(...positions.filter((_, i) => i % 3 === 1)),
          Math.max(...positions.filter((_, i) => i % 3 === 2)),
        ],
        target: 34962,
      })
      const normalAccessor = builder.addAccessor(normals, {
        componentType: 5126,
        type: 'VEC3',
        count: vertexCount,
        target: 34962,
      })
      const uvAccessor = builder.addAccessor(texcoords, {
        componentType: 5126,
        type: 'VEC2',
        count: vertexCount,
        target: 34962,
      })
      const indexAccessor = builder.addAccessor(indices, {
        componentType: 5123,
        type: 'SCALAR',
        count: indices.length,
        min: [0],
        max: [vertexCount - 1],
        target: 34963,
      })
      primitives.push({
        attributes: {
          POSITION: positionAccessor,
          NORMAL: normalAccessor,
          TEXCOORD_0: uvAccessor,
        },
        indices: indexAccessor,
        material: bucket.material,
      })
    }
    return primitives
  }

  // Clips keyed on equipment groups (a spinning propeller, a gaiter pulled
  // down). Position keys are offsets from the rest translation.
  const nodeByUuid = new Map(
    groups.map((g) => [g.bone.uuid, nodes.indexOf(nodeOf.get(g)!)]),
  )
  const animations = (model.animations ?? []).map((animation) => {
    const samplersList: GltfAnimation['samplers'] = []
    const channels: GltfAnimation['channels'] = []
    for (const [uuid, animator] of Object.entries(animation.animators ?? {})) {
      const node = nodeByUuid.get(uuid)
      if (node === undefined) {
        throw new Error(
          `Clip "${animation.name}" keys a node outside "${slug}"`,
        )
      }
      for (const [channel, path] of [
        ['rotation', 'rotation'],
        ['position', 'translation'],
      ] as const) {
        const keys = (animator.keyframes ?? [])
          .filter((k) => k.channel === channel)
          .sort((a, b) => a.time - b.time)
        if (keys.length === 0) continue
        const rest = nodes[node]!.translation ?? [0, 0, 0]
        const values = keys.flatMap((key) => {
          const point = key.data_points?.[0] ?? {}
          const xyz = (['x', 'y', 'z'] as const).map((k) =>
            Number(point[k] ?? 0),
          ) as Vec3
          return channel === 'rotation'
            ? eulerDegToQuat(xyz)
            : xyz.map((v, i) => v + rest[i]!)
        })
        const times = keys.map((k) => k.time)
        const input = builder.addAccessor(new Float32Array(times), {
          componentType: 5126,
          type: 'SCALAR',
          count: times.length,
          min: [Math.min(...times)],
          max: [Math.max(...times)],
        })
        const output = builder.addAccessor(new Float32Array(values), {
          componentType: 5126,
          type: channel === 'rotation' ? 'VEC4' : 'VEC3',
          count: times.length,
        })
        channels.push({ sampler: samplersList.length, target: { node, path } })
        samplersList.push({ input, output, interpolation: 'LINEAR' })
      }
    }
    return { name: animation.name, channels, samplers: samplersList }
  })

  const binary = builder.toBuffer()
  const gltf: GltfDocument = {
    asset: {
      version: '2.0',
      generator:
        'pixel-siege character equipment pipeline (Blockbench .bbmodel)',
      extras: { rigVersion: RIG_VERSION },
    },
    scene: 0,
    scenes: [
      {
        name: slug,
        nodes: [0],
        extras,
      },
    ],
    nodes,
    meshes,
    materials,
    textures: glbTextures,
    images,
    samplers,
    accessors: builder.accessors,
    bufferViews: builder.bufferViews,
    buffers: [{ byteLength: binary.byteLength }],
  }
  if (animations.length > 0) gltf.animations = animations
  return { gltf, binary, slug, attachPoint, bounds, cubes }
}

function main() {
  const [, , sourcePath, outputPath] = process.argv
  if (!sourcePath || !outputPath) {
    console.error(
      'Usage: node tools/character/export-equipment-glb.ts <source.bbmodel> <output.glb>',
    )
    process.exit(1)
  }
  const model = JSON.parse(readFileSync(sourcePath, 'utf8'))
  const { gltf, binary, slug, attachPoint, bounds, cubes } = buildModel(model)
  const glb = packGlb(gltf, binary)
  writeFileSync(outputPath, glb)
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives)
  const triangles = primitives.reduce(
    (sum, primitive) => sum + gltf.accessors[primitive.indices].count / 3,
    0,
  )
  console.log(
    JSON.stringify(
      {
        output: outputPath,
        slug,
        rigVersion: RIG_VERSION,
        attachPoint,
        bytes: glb.byteLength,
        cubes: cubes.length,
        primitives: primitives.length,
        triangles,
        materials: gltf.materials.map((material) => material.name),
        images: gltf.images.length,
        bounds,
      },
      null,
      2,
    ),
  )
}

main()
