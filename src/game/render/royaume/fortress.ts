/*
 * Floors, flights and ramparts. `world/royaume/ramparts.ts` says where each
 * wall runs and where a pillar ends it.
 */
import * as THREE from "three"
import { CROSSROADS, FOUNDATION_Y, RAMPS, SIDE_STEPS, WALL, type Rect } from "@/game/world/royaume/config"
import { FLOORS, TOWER_BOXES, crossroadsHeight, heightAt, isWalkable, isWall, kindAt, type Outline } from "@/game/world/royaume/grid"
import { PILLARS, STRETCHES, runs, topOver, type Pillar, type Point, type Stretch } from "@/game/world/royaume/ramparts"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed, slant, type P3 } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { buildBridge } from "@/game/render/royaume/bridge"
import { bannerMeshes, torchMeshes } from "@/game/render/royaume/emblems"

/** The part of an outline between two lines of constant z. */
const band = (outline: Outline, z0: number, z1: number): Outline => {
  const cut = (o: Outline, z: number, keepAbove: boolean) =>
    o.flatMap((p, i) => {
      const q = o[(i + 1) % o.length]
      const inside = (v: readonly [number, number]) => (keepAbove ? v[1] >= z : v[1] <= z)
      const out: (readonly [number, number])[] = inside(p) ? [p] : []
      if (inside(p) !== inside(q)) out.push([p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), z])

      return out
    })

  return cut(cut(outline, z0, true), z1, false)
}

const paveFloor = (b: MeshBuilder, outline: Outline, heightOf: (x: number, z: number) => number, lift: number) => {
  if (outline.length < 3) return
  const points = outline.map(([x, z]) => new THREE.Vector2(x, z))
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(points, [])) {
    const t = [i, j, k].map((v) => points[v])
    if ((t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y) > 0) t.reverse()
    const p = t.map((v) => [v.x, heightOf(v.x, v.y) + lift, v.y] as const)
    b.triangle(
      p[0],
      p[1],
      p[2],
      t.map((v) => [v.x, v.y] as const),
    )
  }
}

/** Steps over a slope along z or x; each top is the height of its upper edge. */
const steps = (b: MeshBuilder, r: Rect, alongZ: boolean, heightOf: (x: number, z: number) => number) => {
  const length = alongZ ? r.z1 - r.z0 : r.x1 - r.x0
  const count = Math.round(length / 0.9)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * length
    const c = ((i + 1) / count) * length
    const [ax, bx, az, bz] = alongZ ? [r.x0, r.x1, r.z0 + a, r.z0 + c] : [r.x0 + a, r.x0 + c, r.z0, r.z1]
    const y = Math.max(heightOf(ax + 0.001, az + 0.001), heightOf(bx - 0.001, bz - 0.001)) + 0.02
    b.box(ax, bx, y - 1.2, y, az, bz, { foot: 0.55 })
  }
}

const within = (list: readonly Pillar[], x: number, z: number, margin: number) =>
  list.some((p) => Math.abs(x - p.x) < p.hx + margin && Math.abs(z - p.z) < p.hz + margin)

/** Whether a merlon has the top of its rampart for itself: no pillar, tower or higher wall cuts it. */
const stands = (x: number, z: number, top: number, index: number) => {
  if (within(PILLARS, x, z, 1)) return false
  if (TOWER_BOXES.some(({ rect: r }) => x > r.x0 - 1.9 && x < r.x1 + 1.9 && z > r.z0 - 1.9 && z < r.z1 + 1.9)) return false

  return !STRETCHES.some((o, i) => {
    if (i === index) return false
    const other = topOver(o, x, z, 0.8)

    // Two ramparts that share a top share its merlons too.
    return other > top + 0.1 ? o.floor !== STRETCHES[index].floor : other > top - 0.1 && i < index && o.floor !== STRETCHES[index].floor
  })
}

/** What a pillar and a rampart are built with. */
interface Masonry {
  wall: MeshBuilder
  coping: MeshBuilder
  torches: THREE.Matrix4[]
}

/** A square pillar where a rampart ends: a shaft, a course, a cap in four slopes, and a torch over the way. */
const pillar = ({ lamps }: Pick<Context, "lamps">, { wall, coping, torches }: Masonry, { x, z, hx, hz, top }: Pillar) => {
  const [x0, x1, z0, z1] = [x - hx, x + hx, z - hz, z + hz]
  wall.box(x0, x1, FOUNDATION_Y, top - 8, z0, z1, { foot: 0.5 })
  wall.box(x0, x1, top - 8, top - 0.5, z0, z1, { foot: 0.72 })
  coping.box(x0 - 0.25, x1 + 0.25, top - 0.5, top, z0 - 0.25, z1 + 0.25, { bottom: true, foot: 0.8 })
  const ridge = 0.8
  const [a, b, c, d]: P3[] = [
    [x - ridge, top + 1.1, z + ridge],
    [x + ridge, top + 1.1, z + ridge],
    [x + ridge, top + 1.1, z - ridge],
    [x - ridge, top + 1.1, z - ridge],
  ]
  const slope = (p: P3, q: P3, r: P3, s: P3, w: number) =>
    coping.quad(
      p,
      q,
      r,
      s,
      [
        [-w, 0],
        [w, 0],
        [ridge, 2],
        [-ridge, 2],
      ],
      [0.8, 0.8, 1, 1],
    )
  slope([x0, top, z1], [x1, top, z1], b, a, hx)
  slope([x1, top, z1], [x1, top, z0], c, b, hz)
  slope([x1, top, z0], [x0, top, z0], d, c, hx)
  slope([x0, top, z0], [x0, top, z1], a, d, hz)
  coping.flat(x - ridge, x + ridge, z - ridge, z + ridge, top + 1.1)
  coping.box(x - 0.35, x + 0.35, top + 1.1, top + 1.7, z - 0.35, z + 0.35)

  for (const [nx, nz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const [px, pz] = [x + nx * hx, z + nz * hz]
    if (!isWalkable(kindAt(px + nx * 1.5, pz + nz * 1.5))) continue
    const y = heightAt(px + nx * 1.5, pz + nz * 1.5) + 2.3
    if (y + 1.7 > top) continue
    torches.push(placed(px, y, pz, Math.atan2(nx, nz)))
    lamps.add(px + nx * 1.2, y + 0.9, pz + nz * 1.2, 12, 1, 3)
    break
  }
}

interface Facade {
  x: number
  z: number
  nx: number
  nz: number
  top: number
}

export const buildFortress = (ctx: Context) => {
  const { textures: t, shared, root } = ctx
  const paving: Record<string, MeshBuilder> = {
    "1": new MeshBuilder(),
    "2": new MeshBuilder(),
    "3": new MeshBuilder(),
    "4": new MeshBuilder(),
    c: new MeshBuilder(),
  }
  const wall = new MeshBuilder()
  const coping = new MeshBuilder()
  const stair = new MeshBuilder()
  const merlons: THREE.Matrix4[] = []
  const torches: THREE.Matrix4[] = []
  const facades: Facade[] = []

  for (const f of FLOORS) {
    if (f.kind === "g" || f.kind === "b") continue
    if (f.kind === "c") {
      for (let i = 1; i < CROSSROADS.length; i++)
        paveFloor(paving.c, band(f.outline, CROSSROADS[i][0], CROSSROADS[i - 1][0]), (_x, z) => crossroadsHeight(z), 0.02)
    } else if (f.kind === "r") {
      const r = RAMPS.find((ramp) => ramp.x0 === f.outline[0][0] && ramp.z0 === f.outline[0][1])
      if (!r) continue
      if (r.stairs) steps(stair, r, r.up === "n" || r.up === "s", f.heightAt)
      else paveFloor(paving.c, f.outline, f.heightAt, 0.01)
    } else {
      paveFloor(paving[f.kind === "5" ? "4" : f.kind], f.outline, f.heightAt, 0)
    }
  }
  for (const [x0, x1, z0, z1] of SIDE_STEPS) steps(stair, { x0, x1, z0, z1 }, true, (_x, z) => crossroadsHeight(z))

  /** One stretch of rampart: its faces, its coping, its battlements, and the bays its outside shows. */
  const rampart = ({ inA, inB, outA, outB, nx, nz, footA: hA, footB: hB, topA: tA, topB: tB, u0, endA, endB }: Stretch, index: number) => {
    const L = Math.hypot(outB[0] - outA[0], outB[1] - outA[1])
    const mid = Math.min(tA, tB) - 9
    const low = FOUNDATION_Y
    const face = (y0a: number, y1a: number, y0b: number, y1b: number, d0: number, d1: number) =>
      wall.quad(
        [outA[0], y0a, outA[1]],
        [outB[0], y0b, outB[1]],
        [outB[0], y1b, outB[1]],
        [outA[0], y1a, outA[1]],
        [
          [u0, y0a],
          [u0 + L, y0b],
          [u0 + L, y1b],
          [u0, y1a],
        ],
        [d0, d0, d1, d1],
      )
    face(low, mid, low, mid, 0.5, 0.86)
    face(mid, tA, mid, tB, 0.86, 1)
    // Inner face, seen from the floor.
    wall.quad(
      [inB[0], hB - 0.5, inB[1]],
      [inA[0], hA - 0.5, inA[1]],
      [inA[0], tA, inA[1]],
      [inB[0], tB, inB[1]],
      [
        [-u0 - L, hB],
        [-u0, hA],
        [-u0, tA + 0.5],
        [-u0 - L, tB + 0.5],
      ],
      [0.6, 0.6, 1, 1],
    )
    coping.quad(
      [inA[0], tA, inA[1]],
      [outA[0], tA, outA[1]],
      [outB[0], tB, outB[1]],
      [inB[0], tB, inB[1]],
      [
        [0, u0],
        [WALL, u0],
        [WALL, u0 + L],
        [0, u0 + L],
      ],
    )
    // Set back by a hair: an end often stands against the face of another wall.
    const [ux, uz] = [((outB[0] - outA[0]) / L) * 0.05, ((outB[1] - outA[1]) / L) * 0.05]
    const cap = ([px, pz]: Point, [qx, qz]: Point, top: number) =>
      wall.quad(
        [px, low, pz],
        [qx, low, qz],
        [qx, top, qz],
        [px, top, pz],
        [
          [0, low],
          [WALL, low],
          [WALL, top],
          [0, top],
        ],
        [0.6, 0.6, 1, 1],
      )
    if (endA) cap([inA[0] + ux, inA[1] + uz], [outA[0] + ux, outA[1] + uz], tA)
    if (endB) cap([outB[0] - ux, outB[1] - uz], [inB[0] - ux, inB[1] - uz], tB)

    // A projecting course under the top, then the battlements.
    const lip = 0.35
    const along = (s: number): Point => [outA[0] + (outB[0] - outA[0]) * s, outA[1] + (outB[1] - outA[1]) * s]
    const buried = (s: number) => {
      const [x, z] = along(s)

      return STRETCHES.some((o, i) => i !== index && o.floor !== STRETCHES[index].floor && topOver(o, x, z, 0.6) > tA + (tB - tA) * s + 0.1)
    }
    const parts = Math.ceil(L)
    for (const [s0, s1] of runs(parts, (k) => !buried((k + 0.5) / parts))) {
      const [[ax, az], [bx, bz]] = [
        along(s0),
        along(s1),
      ]
      const [yA, yB] = [s0, s1].map((s) => tA + (tB - tA) * s)
      const [p, q] = [
        [ax + nx * lip, az + nz * lip],
        [bx + nx * lip, bz + nz * lip],
      ]
      const [a, b] = [u0 + L * s0, u0 + L * s1]
      const [y0, y1] = [-0.7, 0.02]
      coping.quad(
        [p[0], yA + y0, p[1]],
        [q[0], yB + y0, q[1]],
        [q[0], yB + y1, q[1]],
        [p[0], yA + y1, p[1]],
        [
          [a, y0],
          [b, y0],
          [b, y1],
          [a, y1],
        ],
      )
      coping.quad(
        [p[0], yA + y1, p[1]],
        [q[0], yB + y1, q[1]],
        [bx, yB + y1, bz],
        [ax, yA + y1, az],
        [
          [a, 0],
          [b, 0],
          [b, lip],
          [a, lip],
        ],
      )
      coping.quad(
        [ax, yA + y0, az],
        [bx, yB + y0, bz],
        [q[0], yB + y0, q[1]],
        [p[0], yA + y0, p[1]],
        [
          [a, 0],
          [b, 0],
          [b, lip],
          [a, lip],
        ],
        [0.45, 0.45, 0.45, 0.45],
      )
    }
    const turn = Math.atan2(nx, nz)
    const climb = [((tB - tA) * (outB[0] - outA[0])) / L ** 2, ((tB - tA) * (outB[1] - outA[1])) / L ** 2] as const
    const count = Math.floor(L / 2.6)
    for (let k = 0; k < count; k++) {
      const s = (k + 0.5) / count
      const [x, z] = [along(s)[0] - nx * 0.3, along(s)[1] - nz * 0.3]
      const top = tA + (tB - tA) * s
      if (stands(x, z, top, index)) merlons.push(slant(placed(x, top, z, turn), climb))
    }

    const bays = Math.max(L > 7 ? 1 : 0, Math.floor(L / 13))
    for (let k = 0; k < bays; k++) {
      const s = (k + 0.5) / bays
      const [x, z] = along(s)
      if (!within(PILLARS, x, z, 2.4)) facades.push({ x, z, nx, nz, top: tA + (tB - tA) * s })
    }
  }

  STRETCHES.forEach(rampart)
  const masonry: Masonry = { wall, coping, torches }
  for (const p of PILLARS) pillar(ctx, masonry, p)

  const standard = (m: { map: THREE.Texture; normalMap: THREE.Texture | null }) => surface(shared, { map: m.map, normalMap: m.normalMap, vertexColors: true })
  const add = (b: MeshBuilder, material: THREE.Material) => {
    const mesh = new THREE.Mesh(b.geometry(), material)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  const stone = standard(t.rampart)
  const cope = standard(t.coping)
  const meadow = surface(
    shared,
    {},
    {
      terrain: { grass: t.grass, rock: t.rock, snow: t.snow, dirt: t.dirt },
    },
  )
  for (const k of ["1", "2", "3", "4"]) add(paving[k], meadow)
  add(paving.c, standard(t.crossroads))
  add(stair, standard(t.step))
  add(wall, stone)
  add(coping, cope)

  const block = new MeshBuilder()
  block.box(-0.75, 0.75, -0.02, 1.15, -0.32, 0.32)
  block.box(-0.85, 0.85, 1.15, 1.35, -0.42, 0.42, { bottom: true })
  const battlements = instances(block.geometry(), cope, merlons)
  battlements.castShadow = battlements.receiveShadow = true
  root.add(battlements)

  dressFacades(ctx, facades, stone, torches)
  buildBridge(ctx, stone, cope)
}

/** Buttresses, royal banners and torches on what the ramparts show outside. */
const dressFacades = ({ root, shared, lamps, textures, liberated }: Context, facades: readonly Facade[], stone: THREE.Material, torches: THREE.Matrix4[]) => {
  const b = new MeshBuilder()
  const banners: THREE.Matrix4[] = []
  let k = 0
  for (const f of facades) {
    const px = f.x + f.nx * 5
    const pz = f.z + f.nz * 5
    const beyond = kindAt(px, pz)
    const below = isWalkable(beyond) ? heightAt(px, pz) : FOUNDATION_Y
    if (isWall(beyond) || isWall(kindAt(f.x + f.nx * 1.2, f.z + f.nz * 1.2)) || f.top - below < 7) continue
    const turn = Math.atan2(f.nx, f.nz)
    k++
    const bannered = k % 4 === 0 && f.top - below > 11
    if (bannered) {
      banners.push(placed(f.x + f.nx * 0.42, f.top - 1.2, f.z + f.nz * 0.42, turn))
    } else if (k % 2 === 1) {
      pilaster(b, f, below)
    } else {
      const y = Math.max(below + 3.2, f.top - 3.6)
      torches.push(placed(f.x + f.nx * 0.1, y, f.z + f.nz * 0.1, turn))
      lamps.add(f.x + f.nx * 1.2, y + 0.9, f.z + f.nz * 1.2, 13, 1, 3.2)
    }
  }

  const props = new THREE.Mesh(b.geometry(), stone)
  props.castShadow = props.receiveShadow = true
  root.add(props)
  root.add(...bannerMeshes(shared, liberated, banners, 3.6, 9))
  root.add(...torchMeshes(shared, textures.wood.map, torches))
}

/** A flat pier against the wall, up to the course under the battlements. */
const pilaster = (b: MeshBuilder, f: Facade, below: number) => {
  const [w, d] = [1.7, 0.95]
  const y1 = f.top - 0.7
  const y0 = below - 6
  const p = (side: number, out: number, y: number) => [f.x + f.nz * side + f.nx * out, y, f.z - f.nx * side + f.nz * out] as const
  const uv = (width: number) =>
    [
      [0, y0],
      [width, y0],
      [width, y1],
      [0, y1],
    ] as const
  const tint = [0.55, 0.55, 1, 1]
  b.quad(p(-w, d, y0), p(w, d, y0), p(w, d, y1), p(-w, d, y1), uv(w * 2), tint)
  b.quad(p(w, d, y0), p(w, -0.3, y0), p(w, -0.3, y1), p(w, d, y1), uv(d), tint)
  b.quad(p(-w, -0.3, y0), p(-w, d, y0), p(-w, d, y1), p(-w, -0.3, y1), uv(d), tint)
  b.quad(p(-w, d, y1), p(w, d, y1), p(w, -0.3, y1), p(-w, -0.3, y1), [
    [0, 0],
    [w * 2, 0],
    [w * 2, d],
    [0, d],
  ])
}
