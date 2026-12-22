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
 *
 * Usage:
 *   node tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>
 */

import { readFileSync, writeFileSync } from 'node:fs'
import {
  FACE_NORMALS,
  GlbBuilder,
  cross,
  createTextureMaterials,
  faceCorners,
  faceUvQuad,
  normalize,
  packGlb,
  sub,
} from './glb-common.mjs'

/**
 * Version of the exported rig contract the equipment targets, mirrored from
 * `character-base.glb` (`asset.extras.rigVersion`).
 */
const RIG_VERSION = 1

function parseEquipment(model) {
  const groupsByUuid = new Map((model.groups ?? []).map((g) => [g.uuid, g]))
  const cubesByUuid = new Map(
    (model.elements ?? [])
      .filter((el) => el.type !== 'mesh')
      .map((el) => [el.uuid, el]),
  )

  const bones = []
  const cubes = []
  const visit = (entries, parent) => {
    for (const entry of entries ?? []) {
      const uuid = typeof entry === 'string' ? entry : entry.uuid
      if (groupsByUuid.has(uuid)) {
        bones.push(uuid)
        if (typeof entry !== 'string') visit(entry.children, uuid)
      } else if (cubesByUuid.has(uuid)) {
        if (!parent) {
          throw new Error(
            `Cube "${cubesByUuid.get(uuid).name}" is not inside the attachment group`,
          )
        }
        cubes.push({ cube: cubesByUuid.get(uuid), boneUuid: parent })
      } else if (typeof entry !== 'string') {
        visit(entry.children, parent)
      }
    }
  }
  visit(model.outliner, null)

  if (bones.length !== 1) {
    throw new Error(
      `An equipment source holds exactly one attachment group, found ${bones.length}`,
    )
  }
  const attach = groupsByUuid.get(bones[0])
  if (!/^attach_/.test(attach.name)) {
    throw new Error(
      `The attachment group of an equipment source must be a rig mount (attach_*), found "${attach.name}"`,
    )
  }
  const origin = attach.origin ?? [0, 0, 0]
  if ((attach.rotation ?? [0, 0, 0]).some((v) => Math.abs(v) > 1e-9)) {
    throw new Error('The attachment group must not carry a rotation')
  }
  return { attach, origin, cubes }
}

function buildModel(model) {
  const { attach, origin, cubes } = parseEquipment(model)
  const slug = model.model_identifier || model.name
  if (!slug) throw new Error('The source has no model name')
  const textures = model.textures ?? []
  const builder = new GlbBuilder()
  const { materials, images, glbTextures, samplers, materialForTexture } =
    createTextureMaterials(builder, textures)

  // One primitive per material, all vertices relative to the mount origin.
  const buckets = new Map()
  const ensureBucket = (materialIndex) => {
    if (!buckets.has(materialIndex)) {
      buckets.set(materialIndex, { material: materialIndex, faces: [] })
    }
    return buckets.get(materialIndex)
  }

  const bounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  }
  for (const { cube } of cubes) {
    const [x0, y0, z0] = cube.from.map((v, i) => v - origin[i])
    const [x1, y1, z1] = cube.to.map((v, i) => v - origin[i])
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
      const normal = FACE_NORMALS[direction]
      const winding = cross(
        sub(corners[3], corners[0]),
        sub(corners[2], corners[0]),
      )
      const dot =
        winding[0] * normal[0] + winding[1] * normal[1] + winding[2] * normal[2]
      if (dot <= 0) throw new Error(`Bad winding on ${cube.name}/${direction}`)
      bucket.faces.push({
        corners,
        normal: normalize(normal),
        uvs: faceUvQuad(face, texture),
      })
    }
  }

  const primitives = []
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
  if (primitives.length === 0) {
    throw new Error(`Equipment "${slug}" has no textured face to export`)
  }

  const nodes = [
    {
      name: slug,
      children: [1],
      extras: { attachPoint: attach.name },
    },
    {
      name: attach.name,
      children: [2],
      extras: { attachPoint: attach.name },
    },
    { name: `${slug}-mesh`, mesh: 0 },
  ]
  const hasOffset = origin.some((v) => Math.abs(v) > 1e-9)
  if (hasOffset) nodes[1].translation = [...origin]

  const meshes = [{ name: slug, primitives }]
  const binary = builder.toBuffer()
  const gltf = {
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
        extras: { rigVersion: RIG_VERSION, attachPoint: attach.name },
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
  return { gltf, binary, slug, attachPoint: attach.name, bounds, cubes }
}

function main() {
  const [, , sourcePath, outputPath] = process.argv
  if (!sourcePath || !outputPath) {
    console.error(
      'Usage: node tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>',
    )
    process.exit(1)
  }
  const model = JSON.parse(readFileSync(sourcePath, 'utf8'))
  const { gltf, binary, slug, attachPoint, bounds, cubes } = buildModel(model)
  const glb = packGlb(gltf, binary)
  writeFileSync(outputPath, glb)
  const triangles = gltf.meshes[0].primitives.reduce(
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
        primitives: gltf.meshes[0].primitives.length,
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
