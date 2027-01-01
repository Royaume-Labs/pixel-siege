/*
 * What lies where one looks but never walks: the fence of the clearing, dead
 * trees and logs along the moat, wrecked boats, an old jetty and a fallen
 * watchtower. A few shapes, many copies.
 */
import * as THREE from "three"
import { CLEARING, ISLANDS, LANDING, WATER_Y } from "@/game/world/royaume/config"
import { kindAt } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"
import { seeded } from "@/game/world/royaume/noise"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed, type P3 } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { inStream } from "@/game/render/royaume/streams"
import { groundAt } from "@/game/render/royaume/terrain"

const TOWER = { x: 60, z: 404, turn: 2.75 }
/** `[x, z, turn, list, sink]`: hulls in the water, or drawn up on the bank. */
const BOATS: readonly (readonly [number, number, number, number, number])[] = [
  [-66, 356, 0.5, 0.35, 0.5],
  [6, 352, 2.1, -0.5, 0.9],
  [-108, 340, 1.2, 0.2, 0.35],
  [120, 348, -0.6, 0.45, 0.8],
  [36, 326, 0.2, -0.2, 0.4],
]
/** Nothing grows through these: centre and radius. */
const KEPT: readonly (readonly [number, number, number])[] = [
  [TOWER.x, TOWER.z, 13],
  [ISLANDS[0].x, ISLANDS[0].z, 9],
  [35, 388, 5],
]
export const isKept = (x: number, z: number) => KEPT.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)

/** A beam of `sides` faces between two points, thinner at its end. */
const limb = (b: MeshBuilder, from: P3, to: P3, r0: number, r1: number, sides = 4) => {
  const [p, q] = [
    new THREE.Vector3(...from),
    new THREE.Vector3(...to),
  ]
  const way = q.clone().sub(p)
  const length = way.length()
  way.normalize()
  const side = new THREE.Vector3(0, 1, 0).cross(way)
  if (side.lengthSq() < 0.01) side.set(1, 0, 0)
  side.normalize()
  const up = way.clone().cross(side)
  const ring = (c: THREE.Vector3, r: number) =>
    Array.from({ length: sides }, (_, i): P3 => {
      const a = ((i + 0.5) / sides) * Math.PI * 2
      const v = c
        .clone()
        .addScaledVector(side, Math.cos(a) * r)
        .addScaledVector(up, Math.sin(a) * r)

      return [v.x, v.y, v.z]
    })
  const [low, high] = [
    ring(p, r0),
    ring(q, r1),
  ]
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    b.quad(
      low[i],
      low[j],
      high[j],
      high[i],
      [
        [0, 0],
        [r0 * 1.5, 0],
        [r0 * 1.5, length],
        [0, length],
      ],
      [0.7, 0.7, 1, 1],
    )
    if (i > 1) {
      b.triangle(high[0], high[i - 1], high[i], [
        [0, 0],
        [r1, 0],
        [r1, r1],
      ])
      b.triangle(low[0], low[i], low[i - 1], [
        [0, 0],
        [r0, 0],
        [r0, r0],
      ])
    }
  }
}

const snag = (seed: number) => {
  const random = seeded(seed)
  const b = new MeshBuilder()
  const height = 5 + random() * 2.5
  limb(b, [0, -0.6, 0], [0.3, height, 0.2], 0.42, 0.1, 5)
  for (let i = 0; i < 5; i++) {
    const [y, a, reach] = [height * (0.35 + i * 0.13), i * 2.4 + random(), 1.9 - i * 0.26]
    const elbow: P3 = [Math.cos(a) * reach * 0.6, y + 0.3, Math.sin(a) * reach * 0.6]
    limb(b, [0.1, y, 0.1], elbow, 0.12, 0.08, 3)
    limb(b, elbow, [Math.cos(a + 0.3) * reach, y + 1.1, Math.sin(a + 0.3) * reach], 0.08, 0.02, 3)
  }

  return b.geometry()
}

const log = () => {
  const b = new MeshBuilder()
  limb(b, [-3.1, 0.24, 0], [2.6, 0.34, 0.3], 0.42, 0.22, 6)
  limb(b, [0.6, 0.4, 0.1], [1.3, 1.5, 0.7], 0.12, 0.04, 3)
  limb(b, [-1.2, 0.4, 0], [-0.9, 1.1, -0.9], 0.13, 0.05, 3)
  // The torn root plate.
  for (let i = 0; i < 6; i++) limb(b, [-3, 0.3, 0], [-3.5, 0.3 + Math.sin(i * 1.05) * 1, Math.cos(i * 1.05) * 1], 0.16, 0.04, 3)

  return b.geometry()
}

/** An open rowing boat 5 m long, one plank stove in. It rests on y = 0. */
const hull = () => {
  const b = new MeshBuilder()
  const ribs: {
    z: number
    keel: number
    half: number
    rim: number
  }[] = [
    { z: -2.4, keel: 0.1, half: 0.62, rim: 0.85 },
    { z: -1.2, keel: 0, half: 0.92, rim: 0.76 },
    { z: 0.2, keel: 0, half: 1, rim: 0.74 },
    { z: 1.5, keel: 0.08, half: 0.72, rim: 0.84 },
    { z: 2.7, keel: 0.5, half: 0.05, rim: 1.1 },
  ]
  const section = (r: (typeof ribs)[number], s: number, inset: number): P3[] => [
    [0, r.keel + inset, r.z],
    [s * Math.max(0.02, r.half * 0.72 - inset), r.keel + 0.24 + inset * 0.4, r.z],
    [s * Math.max(0.02, r.half - inset), r.rim, r.z],
  ]
  for (const s of [-1, 1]) {
    for (let i = 1; i < ribs.length; i++) {
      for (const inset of [0, 0.07]) {
        const [p, q] = [
          section(ribs[i - 1], s, inset),
          section(ribs[i], s, inset),
        ]
        for (const k of [0, 1]) {
          if (s > 0 && i === 2 && k === 1) continue
          const uv = [
            [p[k][2], k],
            [q[k][2], k],
            [q[k + 1][2], k + 1],
            [p[k + 1][2], k + 1],
          ] as const
          const shade = inset ? [0.45, 0.45, 0.7, 0.7] : [0.7, 0.7, 1, 1]
          if (s > 0 !== inset > 0) b.quad(q[k], p[k], p[k + 1], q[k + 1], [uv[1], uv[0], uv[3], uv[2]], shade)
          else b.quad(p[k], q[k], q[k + 1], p[k + 1], uv, shade)
        }
      }
      limb(b, [s * ribs[i - 1].half, ribs[i - 1].rim, ribs[i - 1].z], [s * ribs[i].half, ribs[i].rim, ribs[i].z], 0.07, 0.07)
    }
  }
  b.box(-0.62, 0.62, 0.1, 0.85, -2.44, -2.36, { bottom: true })
  for (const z of [-1.3, 0.3]) b.box(-0.82, 0.82, 0.48, 0.54, z - 0.14, z + 0.14, { bottom: true })

  return b.geometry()
}

/** The sister of the watchtower on the island, on its side: it lies along x, its cabin burst. */
const fallenTower = () => {
  const b = new MeshBuilder()
  const foot = [
    [0, 0.3, -2.2],
    [0, 0.3, 2.2],
    [0, 4.4, -2.2],
    [0, 4.4, 2.2],
  ] as const
  const end = foot.map(([, y, z], i): P3 => [i === 3 ? 7 : 13.4, y * (i > 1 ? 0.72 : 1), z * 0.8])
  foot.forEach((p, i) => limb(b, p, end[i], 0.24, 0.22))
  for (const x of [1.5, 5, 9.2]) {
    const k = x / 13.4
    const [z, y] = [2.2 - k * 0.44, 4.4 - k * 1.2]
    limb(b, [x, 0.35, -z], [x, 0.35, z], 0.15, 0.15)
    limb(b, [x, 0.3, -z], [x, y, -z], 0.15, 0.15)
    if (x < 7) limb(b, [x, y, -z], [x, y, z], 0.15, 0.15)
    if (x < 7) limb(b, [x, 0.3, z], [x + 3.4, y - 0.4, z], 0.12, 0.12)
    limb(b, [x, 0.3, -z], [x + 3.4, y - 0.4, -z], 0.12, 0.12)
  }
  // The deck stands on its edge, the roof lies a little further.
  for (let i = 0; i < 7; i++) if (i !== 4) b.box(13.5, 13.75, 0.05, 4.7 - (i % 3) * 0.6, -2.9 + i * 0.83, -2.12 + i * 0.83)
  for (let i = 0; i < 5; i++)
    limb(b, [14.4 + i * 0.95, 0.12 + (i % 2) * 0.1, -2.4 + i * 0.3], [14.9 + i * 0.95, 0.4 + (i % 3) * 0.25, 2.3 - i * 0.2], 0.24, 0.2)
  limb(b, [13.9, 0.2, 2.6], [17.6, 1.5, 3.4], 0.16, 0.12)
  limb(b, [0.8, 0.16, 4], [4.6, 0.16, 5.4], 0.2, 0.18)

  return b.geometry()
}

/** Tilts what `placed` stands upright: `list` around its length, `dip` nose down. */
const tilted = (x: number, y: number, z: number, turn: number, list: number, dip: number, size = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(dip, turn, list, "YXZ")),
    new THREE.Vector3(size, size, size),
  )

export const buildOutskirts = ({ root, shared, textures: t }: Context) => {
  const random = seeded(93)
  const wood = surface(shared, { map: t.wood.map, normalMap: t.wood.normalMap, vertexColors: true, color: 0xb9aca0 })
  const dead = surface(shared, { map: t.wood.map, vertexColors: true, flatShading: true, color: 0xa79a90 })
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, places: readonly THREE.Matrix4[]) => {
    const mesh = instances(geometry, material, places)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }

  // A field fence just past the last step of the clearing, broken here and there.
  const posts: THREE.Matrix4[] = []
  const rails: THREE.Matrix4[] = []
  const around = Math.round((Math.PI * (CLEARING.rx + CLEARING.rz)) / 3)
  const stake = (i: number) => {
    const a = (i / around) * Math.PI * 2

    return [CLEARING.x + Math.cos(a) * (CLEARING.rx + 1.6), CLEARING.z + Math.sin(a) * (CLEARING.rz + 1.6)] as const
  }
  const free = (x: number, z: number) => kindAt(x, z) === "." && !PLACED.some((p) => x > p.x0 - 1 && x < p.x1 + 1 && z > p.z0 - 1 && z < p.z1 + 1)
  for (let i = 0; i < around; i++) {
    const [[x, z], [u, v]] = [
      stake(i),
      stake(i + 1),
    ]
    if (!free(x, z)) continue
    const fallen = random() < 0.12
    const [y, w] = [
      groundAt(x, z),
      groundAt(u, v),
    ]
    posts.push(tilted(x, y, z, random() * 0.4, fallen ? 0.9 : (random() - 0.5) * 0.16, fallen ? 0.5 : (random() - 0.5) * 0.16, 0.92 + random() * 0.2))
    if (!free(u, v)) continue
    const length = Math.hypot(u - x, v - z)
    for (const rise of [0.5, 1.02]) {
      if (random() < 0.16) continue
      // A rail that has lost one nail hangs from the other.
      const drop = fallen || random() < 0.12 ? rise - 0.08 : 0
      const slope = Math.atan2(w - y - drop, length)
      rails.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3((x + u) / 2, (y + w - drop) / 2 + rise, (z + v) / 2),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-(v - z), u - x), slope, "YXZ")),
          new THREE.Vector3(length, 1, 1),
        ),
      )
    }
  }
  // The jetty the boats came from: two rows of piles that wade into the moat, a few boards left.
  const piles: THREE.Matrix4[] = []
  const boards: THREE.Matrix4[] = []
  for (let i = 0; i < 8; i++) {
    for (const s of [-1.3, 1.3])
      if (random() > 0.14) piles.push(tilted(-84 + s, WATER_Y - 2, 375 - i * 2.6, random(), (random() - 0.5) * 0.2, (random() - 0.5) * 0.2, 1))
    if (i < 6 && i !== 3) for (const k of [0, 0.7, 1.4])
      if (random() > 0.25) boards.push(tilted(-84, WATER_Y + 1.12, 375 - i * 2.6 - k, Math.PI + (random() - 0.5) * 0.2, (random() - 0.5) * 0.12, 0))
  }

  const [snags, logs]: THREE.Matrix4[][] = [
    [],
    [],
  ]
  for (let i = 0; i < 9000 && snags.length + logs.length < 320; i++) {
    const [x, z] = [(random() * 2 - 1) * 600, (random() * 2 - 1) * 600]
    if (kindAt(x, z) !== "." || inStream(x, z, 6) || isKept(x, z)) continue
    // Along the banks and about the clearing, where one looks.
    const bank = [
      [14, 0],
      [-14, 0],
      [0, 14],
      [0, -14],
    ].some(([a, b]) => kindAt(x + a, z + b) === "w")
    const rim = Math.hypot((x - CLEARING.x) / CLEARING.rx, (z - CLEARING.z) / CLEARING.rz)
    if (!bank && (rim > 1.45 || random() < 0.4)) continue
    if (rim < 1.12 || Math.hypot(x - LANDING.x, z - LANDING.z) < 20) continue
    const y = groundAt(x, z)
    if (
      Math.max(
        ...[
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ].map(([a, b]) => Math.abs(groundAt(x + a, z + b) - y)),
      ) > 1.2
    ) continue
    if (random() < 0.45) logs.push(tilted(x, y - 0.06, z, random() * 6.3, Math.atan2(groundAt(x + 2, z) - y, 2) * 0.3, 0, 0.8 + random() * 0.5))
    else snags.push(tilted(x, y, z, random() * 6.3, (random() - 0.5) * 0.24, (random() - 0.5) * 0.24, 0.8 + random() * 0.6))
  }

  const post = new MeshBuilder()
  limb(post, [0, -0.5, 0], [0, 1.3, 0], 0.13, 0.1)
  const rail = new MeshBuilder()
  rail.box(-0.5, 0.5, -0.07, 0.07, -0.035, 0.035, { bottom: true })
  const pile = new MeshBuilder()
  limb(pile, [0, -3, 0], [0, 3.6, 0], 0.2, 0.17, 5)
  const board = new MeshBuilder()
  board.box(-1.7, 1.7, -0.05, 0.05, -0.28, 0.28, { bottom: true })
  add(post.geometry(), wood, posts)
  add(rail.geometry(), wood, rails)
  add(pile.geometry(), wood, piles)
  add(board.geometry(), wood, boards)
  const half = Math.ceil(snags.length / 2)
  add(snag(3), dead, snags.slice(0, half))
  add(snag(8), dead, snags.slice(half))
  add(log(), dead, logs)
  add(hull(), wood, [
    ...BOATS.map(([x, z, turn, list, sink]) => tilted(x, WATER_Y - sink, z, turn, list, sink * 0.25, 1.3)),
    tilted(35, groundAt(35, 388) + 0.1, 388, 0.7, 0.32, 0, 1.2),
  ])
  add(fallenTower(), wood, [placed(TOWER.x - Math.cos(TOWER.turn) * 8, groundAt(TOWER.x, TOWER.z) - 0.15, TOWER.z + Math.sin(TOWER.turn) * 8, TOWER.turn)])
}
