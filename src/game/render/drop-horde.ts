/*
 * The zombies seen from the air: scenery only, to show that the city is
 * overrun. They are neither enemies nor obstacles. They stay until the squad is
 * down, when those nearby turn into the first zombies of wave 1.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const COUNT = 1000
/** Metres around the landing zone: the nearest, and the farthest. */
const NEAR = 9
const FAR = 190
/** Above life size, to be read from the aircraft; life size near the ground. */
const SIZE = 1.6

type Box = [w: number, h: number, d: number, x: number, y: number, z: number]

const SKIN = 0x7a9a54
const RAGS = 0x3a3342

/** Head, chest, legs and the two arms held out. */
const PARTS: readonly [Box, number][] = [
  [
    [0.44, 0.42, 0.42, 0, 1.6, 0],
    SKIN,
  ],
  [
    [0.6, 0.66, 0.34, 0, 1.06, 0],
    RAGS,
  ],
  [
    [0.22, 0.74, 0.26, -0.15, 0.37, 0],
    RAGS,
  ],
  [
    [0.22, 0.74, 0.26, 0.15, 0.37, 0],
    RAGS,
  ],
  [
    [0.17, 0.17, 0.7, -0.4, 1.24, -0.3],
    SKIN,
  ],
  [
    [0.17, 0.17, 0.7, 0.4, 1.24, -0.3],
    SKIN,
  ],
]

interface Walker {
  x: number
  y: number
  z: number
  yaw: number
  phase: number
}

function figure(): THREE.BufferGeometry {
  const boxes = PARTS.map(([[w, h, d, x, y, z], color]) => {
    const box = new THREE.BoxGeometry(w, h, d).translate(x, y, z)
    const tint = new THREE.Color(color)
    const colors = new Float32Array(box.attributes['position']!.count * 3)

    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)

    box.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return box
  })

  const merged = mergeGeometries(boxes)!

  for (const box of boxes) box.dispose()

  return merged
}

export interface HordeModel {
  geometry: THREE.BufferGeometry
  material: THREE.Material
}

/**
 * One pose of a rigid zombie model as a single mesh, so that a thousand of
 * them cost one draw call. `null` if the model cannot be merged.
 */
export function bakeZombie(scene: THREE.Object3D, clips: readonly THREE.AnimationClip[]): HordeModel | null {
  const model = scene.clone(true)
  const walk = clips.find(({ name }) => name.startsWith('walk'))

  if (walk) {
    const mixer = new THREE.AnimationMixer(model)
    mixer.clipAction(walk).play()
    mixer.setTime(walk.duration / 4)
  }

  model.updateMatrixWorld(true)
  const parts: THREE.BufferGeometry[] = []
  let material: THREE.Material | null = null
  model.traverse((node) => {
    const mesh = node as THREE.Mesh

    if (!mesh.isMesh) return

    material ??= mesh.material as THREE.Material
    parts.push(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld))
  })
  const geometry = parts.length ? mergeGeometries(parts) : null

  for (const part of parts) part.dispose()

  if (!geometry || !material) return null

  return {
    geometry,
    material: (material as THREE.Material).clone(),
  }
}

export class DropHorde {
  readonly mesh: THREE.InstancedMesh
  #walkers: Walker[] = []
  #dummy = new THREE.Object3D()

  constructor({
    zone,
    heightAt,
    free,
    model,
  }: {
    zone: {
      x: number
      z: number
    }
    heightAt: (x: number, z: number) => number
    /** Whether open ground is found there. */
    free: (x: number, z: number) => boolean
    /** The real zombie; plain boxes without it. */
    model?: HordeModel | null
  }) {
    // Golden angle spiral: an even crowd, the same for the whole squad.
    for (let i = 0; this.#walkers.length < COUNT && i < COUNT * 4; i++) {
      const angle = i * 2.39996
      const radius = NEAR + (FAR - NEAR) * Math.sqrt((i + 0.5) / (COUNT * 2))
      const x = zone.x + Math.cos(angle) * radius + Math.sin(i * 7.1) * 2.5
      const z = zone.z + Math.sin(angle) * radius + Math.cos(i * 5.3) * 2.5

      if (!free(x, z)) continue

      this.#walkers.push({ x, y: heightAt(x, z), z, yaw: i * 1.7, phase: i * 0.9 })
    }

    this.mesh = new THREE.InstancedMesh(
      model?.geometry ?? figure(),
      model?.material ?? new THREE.MeshBasicMaterial({ vertexColors: true }),
      this.#walkers.length,
    )
    this.mesh.name = 'arrival-horde'
    this.mesh.frustumCulled = false
    this.update(0)
  }

  /** Where those standing `min` to `max` metres from a point are, nearest first. */
  near(
    point: {
      x: number
      z: number
    },
    min: number,
    max: number,
  ) {
    const matrix = new THREE.Matrix4()
    const at = new THREE.Vector3()
    return this.#walkers
      .map((walker, index) => {
        this.mesh.getMatrixAt(index, matrix)
        at.setFromMatrixPosition(matrix)
        const distance = Math.hypot(at.x - point.x, at.z - point.z)
        return { x: at.x, z: at.z, yaw: walker.yaw, distance }
      })
      .filter(({ distance }) => distance >= min && distance <= max)
      .sort((a, b) => a.distance - b.distance)
  }

  /** A slow shamble around their own spot; `height` above the ground. */
  update(time: number, height = Infinity) {
    const size = 1 + (SIZE - 1) * Math.min(1, height / 60)
    const dummy = this.#dummy
    this.#walkers.forEach((walker, index) => {
      const step = Math.sin(time * 0.35 + walker.phase) * 1.4
      dummy.position.set(
        walker.x - Math.sin(walker.yaw) * step,
        walker.y + Math.abs(Math.sin(time * 3 + walker.phase)) * 0.06,
        walker.z - Math.cos(walker.yaw) * step,
      )
      dummy.rotation.set(0, walker.yaw, Math.sin(time * 3 + walker.phase) * 0.08)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      this.mesh.setMatrixAt(index, dummy.matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.mesh.dispose()
  }
}
