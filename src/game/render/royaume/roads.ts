/* The tarmac laid on the floors, its kerbs, the junctions and the street lamps. */
import * as THREE from "three"
import { CROSSINGS, LAMPS, ROAD_LINES, type RoadPoint } from "@/game/world/royaume/roads"
import { heightAt } from "@/game/world/royaume/grid"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { roadTexture } from "@/game/render/royaume/textures"

/** A ribbon that follows the ground on both of its edges. */
const ribbon = (line: readonly RoadPoint[], width: number, lift: number, metresPerTile: number) => {
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const index: number[] = []
  line.forEach((p, i) => {
    for (const side of [-1, 0, 1]) {
      const x = p.x + (p.nx * side * width) / 2
      const z = p.z + (p.nz * side * width) / 2
      position.push(x, heightAt(x, z) + lift, z)
      normal.push(0, 1, 0)
      uv.push((side + 1) / 2, p.s / metresPerTile)
    }
    if (!i) return
    const a = (i - 1) * 3
    for (const k of [0, 1]) index.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)

  return g
}

export const buildRoads = ({ root, shared, textures: t, lamps }: Context) => {
  const tarmac = surface(shared, { map: roadTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
  const kerb = surface(shared, { map: t.coping.map, color: 0xb8b0a6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  const plain = surface(shared, { map: t.asphalt.map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })
  ROAD_LINES.forEach(({ line, width }, i) => {
    const edge = new THREE.Mesh(ribbon(line, width + 1.6, 0.045, 8), kerb)
    const road = new THREE.Mesh(ribbon(line, width, 0.065 + i * 0.004, 8), tarmac)
    edge.receiveShadow = road.receiveShadow = true
    root.add(edge, road)
  })
  // Where a road meets another: bare tarmac over the crossing marks.
  ROAD_LINES.forEach(({ line, width }, i) => {
    for (const p of [line[0], line[line.length - 1]]) {
      const other = ROAD_LINES.find((o, j) => j !== i && o.line.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2))
      if (!other) continue
      const r = Math.max(width, other.width) / 2 + 0.4
      const at = other.line.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b))
      const k = other.line.indexOf(at)
      const patch = new THREE.Mesh(ribbon(other.line.slice(Math.max(0, k - Math.ceil(r)), k + Math.ceil(r) + 1), other.width - 1.4, 0.11, 8), plain)
      patch.receiveShadow = true
      root.add(patch)
    }
  })

  // Where two streets of the grid cross: a square of bare tarmac, and a crossing on each side.
  const squares = new MeshBuilder()
  for (const { x, z, w, d } of CROSSINGS) squares.flat(x - w / 2, x + w / 2, z - d / 2, z + d / 2, heightAt(x, z) + 0.115)
  const bare = new THREE.Mesh(squares.geometry(), plain)
  bare.receiveShadow = true
  root.add(bare)

  const post = new MeshBuilder()
  post.box(-0.22, 0.22, 0, 0.5, -0.22, 0.22)
  post.box(-0.08, 0.08, 0.5, 4.9, -0.08, 0.08)
  post.box(-0.06, 0.06, 4.7, 4.85, 0, 1.3, { bottom: true })
  post.box(-0.26, 0.26, 4.62, 4.74, 0.94, 1.46, { bottom: true })
  const places = LAMPS.map((l) => placed(l.x, l.y, l.z, l.turn))
  const iron = instances(post.geometry(), surface(shared, { color: 0x2e2c30, roughness: 0.6, metalness: 0.4 }), places)
  iron.castShadow = true
  const glow = instances(
    new THREE.BoxGeometry(0.36, 0.42, 0.36).translate(0, 4.4, 1.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.95, 0.72) }),
    places,
  )
  root.add(iron, glow)
  for (const l of LAMPS) lamps.add(l.x + Math.sin(l.turn) * 1.2, l.y + 4.2, l.z + Math.cos(l.turn) * 1.2, 15, 0.95, 2.6)
}
