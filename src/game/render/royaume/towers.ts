/* The square towers of the ramparts and the fortified gate. */
import * as THREE from "three"
import { FOUNDATION_Y, GATE } from "@/game/world/royaume/config"
import { TOWER_BOXES } from "@/game/world/royaume/grid"
import type { Context } from "@/game/render/royaume/context"
import { bannerMeshes, torchMeshes } from "@/game/render/royaume/emblems"
import { MeshBuilder, instances, placed } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"

const SIDES = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const

export const buildTowers = ({ root, shared, textures: t, lamps, liberated }: Context) => {
  const stone = new MeshBuilder()
  const coping = new MeshBuilder()
  const timber = new MeshBuilder()
  const windows: THREE.Matrix4[] = []
  const merlons: THREE.Matrix4[] = []
  const torches: THREE.Matrix4[] = []
  const banners: THREE.Matrix4[] = []

  for (const { rect: r, top, gate } of TOWER_BOXES) {
    const [cx, cz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]
    const [hx, hz] = [(r.x1 - r.x0) / 2, (r.z1 - r.z0) / 2]
    const neck = top - 3.4
    stone.box(r.x0, r.x1, FOUNDATION_Y, top - 13, r.z0, r.z1, { foot: 0.5 })
    stone.box(r.x0, r.x1, top - 13, neck, r.z0, r.z1, { foot: 0.85 })
    // A crown wider than the shaft, on corbels.
    const o = 1.1
    stone.box(r.x0 - o, r.x1 + o, neck, top, r.z0 - o, r.z1 + o, { foot: 0.72, bottom: true })
    coping.box(r.x0 - o - 0.2, r.x1 + o + 0.2, top - 0.35, top + 0.1, r.z0 - o - 0.2, r.z1 + o + 0.2, { bottom: true })
    for (const [nx, nz] of SIDES) {
      const [reach, half] = nx ? [hx, hz] : [hz, hx]
      const turn = Math.atan2(nx, nz)
      const count = Math.floor((half * 2 + o * 2) / 2.5)
      for (let i = 0; i < count; i++) {
        const s = ((i + 0.5) / count - 0.5) * (half * 2 + o * 2)
        merlons.push(placed(cx + nx * (reach + o - 0.35) + nz * s, top + 0.1, cz + nz * (reach + o - 0.35) + nx * s, turn))
      }
      for (let i = 0; i < Math.floor(half); i++) {
        const s = ((i + 0.5) / Math.floor(half) - 0.5) * half * 2
        const [px, pz] = [cx + nx * (reach + 0.45) + nz * s, cz + nz * (reach + 0.45) + nx * s]
        coping.box(px - 0.45, px + 0.45, neck - 1.1, neck, pz - 0.45, pz + 0.45, { bottom: true, foot: 0.6 })
      }
      for (const s of [-half * 0.42, half * 0.42]) windows.push(placed(cx + nx * (reach + 0.03) + nz * s, neck - 3.6, cz + nz * (reach + 0.03) + nx * s, turn))
      if (!gate) lamps.add(cx + nx * (reach + 2), neck - 5, cz + nz * (reach + 2), 9, 0.7, 0)
    }
    if (gate) {
      for (const s of [-1, 1]) {
        const x = cx + s * 5.2
        torches.push(placed(x, 3.2, r.z1, 0))
        lamps.add(x, 4, r.z1 + 1.4, 17, 1.4, 4)
      }
      banners.push(placed(cx, top - 5.2, r.z1 + 0.35, 0))
    }
  }

  // The gate: a deep vault between two towers, the portcullis up. Its leaves move: the fixtures draw them.
  const { x, z, clear } = GATE
  stone.box(x - 10, x + 10, clear, clear + 7, z - 4, z + 8, { bottom: true, foot: 0.7 })
  coping.box(x - 10, x + 10, clear + 6.6, clear + 7.1, z - 4.3, z + 8.3, { bottom: true })
  for (let i = 0; i < 8; i++) merlons.push(placed(x - 8.75 + i * 2.5, clear + 7.1, z + 7.9, 0))
  for (let i = -8; i <= 8; i++) {
    timber.box(x + i * 1.2 - 0.12, x + i * 1.2 + 0.12, clear - 1.7, clear, z + 5, z + 5.25, { bottom: true })
  }
  for (const y of [clear - 0.6, clear - 1.3]) timber.box(x - 10, x + 10, y, y + 0.2, z + 4.95, z + 5.3, { bottom: true })
  lamps.add(x, 5, z, 18, 1.3, 0)
  banners.push(placed(x, clear + 6.3, z + 8.45, 0, 1.5, 0.85, 1))

  const add = (
    b: MeshBuilder,
    m: {
      map: THREE.Texture
      normalMap: THREE.Texture | null
    },
  ) => {
    const mesh = new THREE.Mesh(b.geometry(), surface(shared, { map: m.map, normalMap: m.normalMap, vertexColors: true }))
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)

    return mesh.material
  }
  add(stone, t.rampart)
  const cope = add(coping, t.coping)
  add(timber, t.wood)
  const block = new MeshBuilder()
  block.box(-0.75, 0.75, -0.02, 1.5, -0.35, 0.35)
  const crown = instances(block.geometry(), cope, merlons)
  crown.castShadow = crown.receiveShadow = true
  root.add(crown)
  root.add(instances(new THREE.PlaneGeometry(0.9, 2.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.15, 0.36) }), windows))
  root.add(...torchMeshes(shared, t.wood.map, torches), ...bannerMeshes(shared, liberated, banners, 5, 10))
}
