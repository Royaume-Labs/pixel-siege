/* The Blender models, set down where the map says, and the paving around them. */
import * as THREE from "three"
import { PAVINGS } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"
import { MODELS, PARTS, turned } from "@/game/world/royaume/model-data"
import { APRONS, PLACED } from "@/game/world/royaume/models"
import { createMaterials } from "@/game/render/royaume/building-materials"
import type { Context } from "@/game/render/royaume/context"
import { bannerMeshes, torchMeshes } from "@/game/render/royaume/emblems"
import { MeshBuilder, placed, slant } from "@/game/render/royaume/mesh-builder"
import type { StaticScene } from "@/game/render/royaume/static-scene"

/** Each model as its pieces, one per material. */
export type Models = Map<
  string,
  {
    material: string
    geometry: THREE.BufferGeometry
  }[]
>

/** The pieces of the scenes the game caches, read once: a second run finds them as the first left them. */
const read = new WeakMap<THREE.Object3D, Models>()

/** What a scene of the map holds, by model and material. */
const piecesOf = (scene: THREE.Object3D): Models => {
  const known = read.get(scene)
  if (known) return known
  const models: Models = new Map()
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const material = Array.isArray(o.material) ? o.material[0] : o.material
    const geometry = o.geometry
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    // Only the shadows read them: the faces are lit flat.
    geometry.computeVertexNormals()
    // A model of one material is a mesh, one of several is a group of meshes.
    const name = o.name in MODELS ? o.name : (o.parent?.name ?? "")
    const pieces = models.get(name)
    if (pieces) pieces.push({ material: material.name, geometry })
    else models.set(name, [{ material: material.name, geometry }])
  })
  read.set(scene, models)

  return models
}

/** The models of every part of the map, as a loader of the game hands them over. */
export const loadModels = async (load: (part: string) => Promise<{ scene: THREE.Object3D }>): Promise<Models> => {
  const files = await Promise.all(PARTS.map((part) => load(part)))
  const models: Models = new Map()
  for (const { scene } of files) for (const [name, pieces] of piecesOf(scene)) models.set(name, [...(models.get(name) ?? []), ...pieces])

  return models
}

export const buildBuildings = (ctx: Context, models: Models, scene: StaticScene) => {
  const { root, shared, lamps, textures, liberated } = ctx
  const materials = createMaterials(ctx)
  const byName: Readonly<Record<string, THREE.Material | undefined>> = materials
  const torches: THREE.Matrix4[] = []
  const banners: THREE.Matrix4[] = []

  for (const p of PLACED) {
    const matrix = slant(placed(p.x, p.y, p.z, (p.turn * Math.PI) / 2 + p.yaw), p.slope)
    const small = (p.x1 - p.x0) * (p.z1 - p.z0) < 75 && !/tower|mast|flood|pole$/.test(p.model)
    for (const [name, size] of [
      [p.model, small ? "small" : "large"],
      [`${p.model}~in`, "room"],
    ] as const) {
      for (const { material, geometry } of models.get(name) ?? []) {
        const m = byName[material]
        if (!m) throw new Error(`${name} asks for an unknown material: ${material}`)
        // The castle is the horizon: it never leaves the card.
        scene.add(size, m, geometry, matrix, p.model === "castle")
      }
    }
    const at = (x: number, z: number) => {
      const [a, b] = turned(x * Math.cos(p.yaw) + z * Math.sin(p.yaw), z * Math.cos(p.yaw) - x * Math.sin(p.yaw), p.turn)

      return [p.x + a, p.z + b] as const
    }
    const { lights = [], torches: fires = [], banners: flags = [] } = MODELS[p.model]
    for (const [x, y, z, radius, power, halo, flicker] of lights) lamps.add(...withHeight(at(x, z), p.y + y), radius, power, halo, flicker)
    for (const [x, y, z, turn] of fires) torches.push(placed(...withHeight(at(x, z), p.y + y), ((p.turn + turn) * Math.PI) / 2))
    for (const [x, y, z, turn, scale] of flags) banners.push(placed(...withHeight(at(x, z), p.y + y), ((p.turn + turn) * Math.PI) / 2, scale))
  }
  root.add(...torchMeshes(shared, textures.wood.map, torches), ...bannerMeshes(shared, liberated, banners, 3.6, 9))

  const slabs = new MeshBuilder()
  const asphalt = new MeshBuilder()
  // Slabs lie over the asphalt. Two pieces of the same show the same drawing: they may share a level.
  for (const r of [...PAVINGS, ...APRONS]) {
    const b = "with" in r && r.with === "asphalt" ? asphalt : slabs
    b.flat(r.x0, r.x1, r.z0, r.z1, heightAt((r.x0 + r.x1) / 2, r.z0 + 0.5) + (b === asphalt ? 0.01 : 0.03))
  }
  for (const [b, m] of [
    [slabs, materials.slabs],
    [asphalt, materials.asphalt],
  ] as const) {
    const mesh = new THREE.Mesh(b.geometry(), m)
    mesh.receiveShadow = true
    root.add(mesh)
  }

  return materials
}

const withHeight = ([x, z]: readonly [number, number], y: number) => [x, y, z] as const
