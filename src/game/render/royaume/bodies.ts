/* The dead: poses taken from the zombies of the game, baked once and copied. */
import * as THREE from "three"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import { FLAT, heightAt, slopeAt } from "@/game/world/royaume/grid"
import { MODELS, turned } from "@/game/world/royaume/model-data"
import { PLACED } from "@/game/world/royaume/models"
import { BODIES } from "@/game/world/royaume/remains"
import type { Context } from "@/game/render/royaume/context"
import { slant } from "@/game/render/royaume/mesh-builder"
import type { GltfResource } from "@/game/render/model-loader"
import type { StaticScene } from "@/game/render/royaume/static-scene"
import { surface } from "@/game/render/royaume/surface"

const KINDS = ["standard", "runner", "fleshy"]
/** Height of a zombie in the game, in metres. */
const TALL = 1.95
/** Clip and moment, from 0 to 1, of each pose. */
const POSES: readonly (readonly [clip: RegExp, at: number])[] = [
  [/^death_backward$/, 0.999],
  [/^death_forward$/, 0.999],
]

export interface Dead {
  geometry: THREE.BufferGeometry[]
  /** The skin of the kind, which the live zombies share: not the view's to dispose of. */
  map: THREE.Texture
}

const skinOf = (material: THREE.Material | THREE.Material[]) => {
  const one = Array.isArray(material) ? material[0] : material

  return one instanceof THREE.MeshStandardMaterial ? one.map : null
}

/** Loads the zombies and freezes each one in every pose. `zombie` hands over the model of a kind, as the game caches it. */
export const loadDead = async (zombie: (kind: string) => Promise<GltfResource>): Promise<Dead[]> =>
  Promise.all(
    KINDS.map(async (kind) => {
      const { scene, animations = [] } = await zombie(kind)
      // Posed on a copy: the model the live zombies are made of stays as it was.
      const posed = clone(scene)
      const meshes: THREE.Mesh[] = []
      posed.traverse((o) => o instanceof THREE.Mesh && meshes.push(o))
      posed.updateMatrixWorld(true)
      const size = new THREE.Box3().setFromObject(posed)
      const scale = TALL / (size.max.y - size.min.y)
      const geometry = POSES.map(([clip, at]) => {
        const action = animations.find((a) => clip.test(a.name)) ?? animations[0]
        if (!action) throw new Error(`The zombie ${kind} has no clip to die by`)
        const mixer = new THREE.AnimationMixer(posed)
        mixer.clipAction(action).setLoop(THREE.LoopOnce, 1).play()
        mixer.setTime(action.duration * at)
        posed.updateMatrixWorld(true)
        const baked = bake(meshes, scale)
        mixer.stopAllAction()
        mixer.uncacheRoot(posed)

        return baked
      })
      const map = meshes.map((m) => skinOf(m.material)).find((skin) => skin)
      if (!map) throw new Error(`The zombie ${kind} has no skin`)

      return { geometry, map }
    }),
  )

const bake = (meshes: readonly THREE.Mesh[], scale: number) => {
  const [position, normal, uv]: number[][] = [
    [],
    [],
    [],
  ]
  const p = new THREE.Vector3()
  const turn = new THREE.Matrix3()
  for (const m of meshes) {
    const g = m.geometry
    turn.getNormalMatrix(m.matrixWorld)
    for (let i = 0; i < (g.index?.count ?? g.attributes.position.count); i++) {
      const k = g.index ? g.index.getX(i) : i
      p.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m.matrixWorld)
      position.push(p.x * scale, p.y * scale, p.z * scale)
      p.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(turn).normalize()
      normal.push(p.x, p.y, p.z)
      uv.push(g.attributes.uv.getX(k), g.attributes.uv.getY(k))
    }
  }
  // Whatever the clip did, the pose rests on the ground.
  let low = Infinity
  for (let i = 1; i < position.length; i += 3) low = Math.min(low, position[i])
  for (let i = 1; i < position.length; i += 3) position[i] -= low
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))

  return g
}

export const buildBodies = ({ shared }: Pick<Context, "shared">, dead: readonly Dead[], scene: StaticScene) => {
  const materials = dead.map((d) => surface(shared, { map: d.map, alphaTest: 0.05, side: THREE.DoubleSide, color: 0xb8aca6 }))
  let n = 0
  const put = (x: number, y: number, z: number, yaw: number, pose: number, tilt: readonly [number, number] = FLAT) => {
    const k = (n++ * 7) % dead.length
    scene.add("small", materials[k], dead[k].geometry[pose], slant(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), tilt))
  }
  for (const p of PLACED) {
    for (const [x, y, z, yaw, pose] of MODELS[p.model].bodies ?? []) {
      const [a, b] = turned(x, z, p.turn)
      put(p.x + a, p.y + y, p.z + b, yaw + (p.turn * Math.PI) / 2, pose)
    }
  }
  for (const [x, z, yaw, pose] of BODIES) put(x, heightAt(x, z) + 0.09, z, yaw, pose, slopeAt(x, z))
}

/** The skins the dead borrow are the game's: they outlive the view. */
export const borrowedSkins = (dead: readonly Dead[]) => dead.map(({ map }) => map)
