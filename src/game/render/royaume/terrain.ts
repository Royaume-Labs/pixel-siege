/*
 * The world around the fortress: ledges, cliffs, the bed of the moat, hills and
 * mountains, as one smooth relief. None of it is walked on but the clearing.
 */
import * as THREE from "three"
import { CLEARING, FOUNDATION_Y, GRID_HALF, ISLANDS, WATER_Y, WORLD_HALF } from "@/game/world/royaume/config"
import { N, at, cellOf, heightAt, isWalkable, isWall, kind, spread, centre } from "@/game/world/royaume/grid"
import { fbm, noise, ridged, smoothstep } from "@/game/world/royaume/noise"
import type { Context } from "@/game/render/royaume/context"
import { withStreams } from "@/game/render/royaume/streams"
import { surface } from "@/game/render/royaume/surface"

const toShore = spread((k) => k === "w" || k === "b" || k === "i").distance
const toFloor = spread((k) => isWalkable(k) && k !== "g" && k !== "b")
const sectors = (["1", "2", "3", "4"] as const).map((k) => spread((c) => c === k).distance)
/** Rough height of the ledges at the foot of each sector. */
const LEDGE = [-5, 1, 9, 27]

const wildHeight = (x: number, z: number) => {
  const r = Math.hypot(x, z * 1.02)
  const south = smoothstep(150, 700, z)
  const hills = smoothstep(430, 1000, r) * (18 + fbm(x / 230, z / 230) * 105) * (1 - south * 0.5)
  const range = smoothstep(800, 1450, r + (noise(x / 300, z / 300) - 0.5) * 320)
  const peaks = range * (50 + ridged(x / 640 + 3.1, z / 640 + 1.7, 7) * 620) * (1 - south * 0.3)

  return 3 + fbm(x / 55, z / 55, 3) * 6 + hills + peaks
}

/** Height of the relief as it is drawn, water bed included. */
export const reliefAt = (x: number, z: number) => {
  const ix = cellOf(x)
  const iz = cellOf(z)
  if (ix < 2 || iz < 2 || ix >= N - 2 || iz >= N - 2) return wildHeight(x, z)
  const i = at(ix, iz)
  const k = kind[i]
  if (k === "g") return 0
  // The bank reaches under the end of the bridge.
  if (k === "b" && z > 379) return -2
  if (k === "w" || k === "b") return FOUNDATION_Y
  if (k === "i") {
    const s = ISLANDS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b))
    const d = Math.hypot(s.x - x, s.z - z) / s.r

    return s.top - Math.max(0, d - 0.55) * 7 + (noise(x / 4, z / 4) - 0.5) * (s === ISLANDS[0] && d < 0.6 ? 0 : 2.4)
  }
  if (k === ".") {
    const shore = toShore[i]
    const clearing = Math.hypot((x - CLEARING.x) / CLEARING.rx, (z - CLEARING.z) / CLEARING.rz)
    const calm = smoothstep(1, 1.9, clearing)
    const wild = Math.min(wildHeight(x, z), 1.5 + noise(x / 26, z / 26) * 4 + shore * (0.22 + noise(x / 80, z / 80) * 0.6))

    return withStreams(x, z, wild * calm + (1 - calm) * smoothstep(1, 1.25, clearing) * 1.4)
  }
  if (isWalkable(k)) return heightAt(x, z) - 5

  let sum = 0
  let weight = 0
  sectors.forEach((d, s) => {
    const w = 1 / (d[i] + 3) ** 2.2
    sum += LEDGE[s] * w
    weight += w
  })
  const j = toFloor.from[i]
  const floor = heightAt(centre(j % N), centre(Math.floor(j / N)))
  const d = toFloor.distance[i]
  const h = sum / weight - Math.max(0, d - 10) * 0.32 + (fbm(x / 13, z / 13, 3) - 0.5) * 7
  const capped = Math.max(WATER_Y + 2.5, Math.min(h, floor - 3 + Math.max(0, d - 6) * 0.25))

  return isWall(k) ? Math.min(capped, floor - 3) : capped
}

const grid = (half: number, cell: number, height: (x: number, z: number) => number) => {
  const n = Math.round((2 * half) / cell)
  const position = new Float32Array((n + 1) ** 2 * 3)
  const index: number[] = []
  for (let iz = 0; iz <= n; iz++) {
    for (let ix = 0; ix <= n; ix++) {
      const x = ix * cell - half
      const z = iz * cell - half
      position.set([x, height(x, z), z], (iz * (n + 1) + ix) * 3)
      if (ix === n || iz === n) continue
      const a = iz * (n + 1) + ix
      const b = a + 1
      const c = a + n + 1
      const d = c + 1
      // The diagonal alternates, so that no slope reads as a comb.
      if ((ix + iz) % 2) index.push(a, c, b, b, c, d)
      else index.push(a, c, d, a, d, b)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()

  return g
}

const NEAR_CELL = 4
const FAR_CELL = 20
/** The far relief dips under the near one along the seam. */
const farHeight = (x: number, z: number) => wildHeight(x, z) - (Math.max(Math.abs(x), Math.abs(z)) < GRID_HALF - 1 ? 60 : 0)

/** Height of the relief as its triangles draw it: what stands on it neither floats nor sinks. */
export const groundAt = (x: number, z: number) => {
  const near = Math.max(Math.abs(x), Math.abs(z)) < GRID_HALF
  const [half, cell, height] = near ? ([GRID_HALF, NEAR_CELL, reliefAt] as const) : ([WORLD_HALF, FAR_CELL, farHeight] as const)
  const [ix, iz] = [
    Math.floor((x + half) / cell),
    Math.floor((z + half) / cell),
  ]
  const [u, v] = [(x + half) / cell - ix, (z + half) / cell - iz]
  const corner = (i: number, j: number) => height((ix + i) * cell - half, (iz + j) * cell - half)
  const [a, b, c, d] = [
    corner(0, 0),
    corner(1, 0),
    corner(0, 1),
    corner(1, 1),
  ]
  if ((ix + iz) % 2) return u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d)

  return v > u ? a + v * (c - a) + u * (d - c) : a + u * (b - a) + v * (d - b)
}

export const buildTerrain = ({ root, shared, textures: t }: Context) => {
  const material = surface(
    shared,
    { flatShading: true },
    {
      terrain: { grass: t.grass, rock: t.rock, snow: t.snow, dirt: t.dirt },
    },
  )
  const near = new THREE.Mesh(grid(GRID_HALF, NEAR_CELL, reliefAt), material)
  near.receiveShadow = near.castShadow = true
  const far = new THREE.Mesh(grid(WORLD_HALF, FAR_CELL, farHeight), material)
  root.add(near, far)
}
