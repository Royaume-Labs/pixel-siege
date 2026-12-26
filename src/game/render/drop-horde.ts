/*
 * The zombies seen from the air: scenery only, to show that the city is
 * overrun. They are neither enemies nor obstacles, and go before the landing.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const COUNT = 1600
/** Metres around the landing zone: the nearest, and the farthest. */
const NEAR = 9
const FAR = 190
/** Above life size, to be read from the aircraft. */
const SIZE = 1.7

type Box = [w: number, h: number, d: number, x: number, y: number, z: number]

const SKIN = 0x7a9a54
const RAGS = 0x3a3342

/** Head, chest, legs and the two arms held out. */
const PARTS: readonly [Box, number][] = [
  [[0.44, 0.42, 0.42, 0, 1.6, 0], SKIN],
  [[0.6, 0.66, 0.34, 0, 1.06, 0], RAGS],
  [[0.22, 0.74, 0.26, -0.15, 0.37, 0], RAGS],
  [[0.22, 0.74, 0.26, 0.15, 0.37, 0], RAGS],
  [[0.17, 0.17, 0.7, -0.4, 1.24, -0.3], SKIN],
  [[0.17, 0.17, 0.7, 0.4, 1.24, -0.3], SKIN],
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

export class DropHorde {
  readonly mesh: THREE.InstancedMesh
  #walkers: Walker[] = []
  #dummy = new THREE.Object3D()

  constructor({
    zone,
    heightAt,
    free,
  }: {
    zone: { x: number; z: number }
    heightAt: (x: number, z: number) => number
    /** Whether open ground is found there. */
    free: (x: number, z: number) => boolean
  }) {
    // Golden angle spiral: an even crowd, the same for the whole squad.
    for (let i = 0; this.#walkers.length < COUNT && i < COUNT * 4; i++) {
      const angle = i * 2.39996
      const radius = NEAR + (FAR - NEAR) * Math.sqrt((i + 0.5) / (COUNT * 2))
      const x = zone.x + Math.cos(angle) * radius + Math.sin(i * 7.1) * 2.5
      const z = zone.z + Math.sin(angle) * radius + Math.cos(i * 5.3) * 2.5
      if (!free(x, z)) continue
      this.#walkers.push({
        x,
        y: heightAt(x, z),
        z,
        yaw: i * 1.7,
        phase: i * 0.9,
      })
    }
    this.mesh = new THREE.InstancedMesh(
      figure(),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
      this.#walkers.length,
    )
    this.mesh.name = 'arrival-horde'
    this.mesh.frustumCulled = false
    this.update(0)
  }

  /** A slow shamble around their own spot. */
  update(time: number) {
    const dummy = this.#dummy
    this.#walkers.forEach((walker, index) => {
      const step = Math.sin(time * 0.35 + walker.phase) * 1.4
      dummy.position.set(
        walker.x - Math.sin(walker.yaw) * step,
        walker.y + Math.abs(Math.sin(time * 3 + walker.phase)) * 0.06,
        walker.z - Math.cos(walker.yaw) * step,
      )
      dummy.rotation.set(
        0,
        walker.yaw,
        Math.sin(time * 3 + walker.phase) * 0.08,
      )
      dummy.scale.setScalar(SIZE)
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
