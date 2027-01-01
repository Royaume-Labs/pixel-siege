/* The targets of the shooting range, their lever, and the bank that stops the shots. */
import * as THREE from "three"
import { RANGE } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"
import type { ShootingRange } from "@/game/world/royaume/range"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { painted } from "@/game/render/royaume/textures"

/** A zombie on a board, with its rings: 28 by 60 texels. */
const targetTexture = () =>
  painted(
    28,
    60,
    (ctx) => {
      for (let y = 0; y < 60; y++) {
        for (let x = 0; x < 28; x++) {
          const d = Math.abs(x - 13.5)
          const head = Math.hypot(d, (y - 9) * 0.95) < 7.4
          const body = y > 16 && y < 58 && d < (y < 21 ? 7 + (y - 16) : y < 44 ? 12 : 9)
          if (!head && !body) continue
          const ring = Math.hypot(d, y - 30)
          const eye = head && y > 7 && y < 11 && d > 2 && d < 5
          const mouth = head && y === 13 && d < 4
          let c = head ? [118, 148, 88] : [150, 52, 44]
          if (body && !head) c = ring < 2.6 ? [236, 190, 78] : ring < 5.6 ? [232, 220, 196] : ring < 8.6 ? [150, 52, 44] : ring < 11 ? [232, 220, 196] : c
          if (eye) c = [255, 72, 48]
          if (mouth) c = [40, 26, 26]
          const k = d > 11 || (head && y < 4) ? 1.12 : y > 54 ? 0.72 : 1
          ctx.fillStyle = `rgb(${c[0] * k},${c[1] * k},${c[2] * k})`
          ctx.fillRect(x, y, 1, 1)
        }
      }
    },
    { colours: true },
  )

export const buildRange = ({ root, shared, textures: t, onFrame }: Context, range: ShootingRange) => {
  const board = new THREE.PlaneGeometry(0.88, 1.88).translate(0, 0.94, 0)
  const boards = new THREE.InstancedMesh(board, surface(shared, { map: targetTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), range.targets.length)
  boards.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  boards.frustumCulled = false
  boards.receiveShadow = true

  const earth = new MeshBuilder()
  const iron = new MeshBuilder()
  for (const q of range.targets) iron.box(q.x - 0.5, q.x + 0.5, q.y, q.y + 0.1, q.z - 0.1, q.z + 0.1)
  // Bags behind the last row.
  const z = RANGE.z - RANGE.distances[RANGE.distances.length - 1] - 3
  const y = heightAt(RANGE.x, z)
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 24; i++) {
      const x = RANGE.x - 12.4 + i + (row % 2) * 0.5
      earth.box(x + 0.02, x + 0.98, y + row * 0.36, y + row * 0.36 + 0.35, z - 1 + row * 0.07, z + 1 - row * 0.1, { foot: 0.7 })
    }
  }
  const { x: lx, z: lz } = RANGE.lever
  const ly = heightAt(lx, lz)
  iron.box(lx - 0.22, lx + 0.22, ly, ly + 0.95, lz - 0.22, lz + 0.22)
  for (const [b, m] of [
    [iron, surface(shared, { color: 0x50535f, roughness: 0.5, metalness: 0.3 })],
    [earth, surface(shared, { map: t.bags.map, normalMap: t.bags.normalMap, vertexColors: true })],
  ] as const) {
    const mesh = new THREE.Mesh(b.geometry(), m)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  const handle = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.7, 0.08).translate(0, 0.35, 0), surface(shared, { color: 0xc4302a }), 1)
  handle.frustumCulled = false
  root.add(boards, handle)

  const m = new THREE.Matrix4()
  const turn = new THREE.Matrix4()
  let last = 0
  let pull = 0
  onFrame.push((time) => {
    const dt = Math.min(0.05, Math.max(0, time - last))
    last = time
    range.update(dt)
    range.targets.forEach((q, i) => boards.setMatrixAt(i, m.makeRotationX(-(1 - q.up) * 1.5).setPosition(q.x, q.y + 0.06, q.z)))
    boards.instanceMatrix.needsUpdate = true
    pull += ((range.raised ? 0.7 : -0.7) - pull) * Math.min(1, dt * 12)
    handle.setMatrixAt(0, turn.makeRotationX(pull).setPosition(lx, ly + 0.9, lz))
    handle.instanceMatrix.needsUpdate = true
  })
}
