/* Blood, soot, tyres and papers: flat pictures of one atlas, laid on floors and walls in one mesh. */
import * as THREE from "three"
import { heightAt } from "@/game/world/royaume/grid"
import { MODELS, turned } from "@/game/world/royaume/model-data"
import { PLACED } from "@/game/world/royaume/models"
import { hash } from "@/game/world/royaume/noise"
import { MARK_KINDS } from "@/game/world/royaume/placements"
import { MARKS } from "@/game/world/royaume/remains"
import type { Context } from "@/game/render/royaume/context"
import { surface } from "@/game/render/royaume/surface"
import { step, wrap, painter, crisp, type Rgb } from "@/game/render/royaume/textures"

const S = 64

/** Colour and opacity of a texel of each kind; `x`, `y` run from 0 to 63, `r` is the distance to the centre, 0 to 1. */
const PAINT: Record<(typeof MARK_KINDS)[number], (x: number, y: number, r: number, n: number) => [Rgb, number]> = {
  pool: (_x, _y, r, n) => [r + n * 0.5 < 0.62 ? [66, 8, 10] : [92, 14, 14], r + n * 0.7 < 0.95 ? 0.94 : 0],
  smear: (x, y, _r, n) => [
    [88, 14, 14],
    Math.abs(x - 31.5 + Math.sin(y / 9) * 4) < 15 - n * 9 + (y > 50 ? 6 : 0) && hash(x, y >> 4) > 0.25 + (64 - y) / 110 && y > 2 && y < 61 ? 0.85 : 0,
  ],
  splash: (x, y, r, n) => [[100, 16, 16], r + n < 0.72 || (hash(x >> 1, y >> 1) > 0.86 && r < 0.95) ? 0.92 : 0],
  hand: (x, y) => {
    const print = (cx: number, cy: number) =>
      Math.hypot(x - cx, (y - cy) * 0.9) < 6 ||
      [-6, -2, 2, 6].some((f) => Math.abs(x - cx - f * 1.1) < 1.6 && y < cy && y > cy - 14 + Math.abs(f)) ||
      (Math.abs(x - cx - 8) < 2.6 && Math.abs(y - cy) < 3)
    const trail = (cx: number, cy: number) => Math.abs(x - cx) < 5 && y > cy && y < cy + 26 && hash(x, 3) > (y - cy) / 28

    return [[104, 16, 16], print(18, 20) || print(44, 28) || trail(18, 20) || trail(44, 28) ? 0.9 : 0]
  },
  soot: (_x, _y, r, n) => [[14, 12, 13], step(Math.max(0, 1.05 - r - n * 0.45), 5) * 0.92],
  puddle: (_x, y, r, n) => [r + n * 0.6 < 0.74 && (y + Math.floor(n * 9)) % 17 < 3 ? [92, 60, 70] : [30, 28, 38], r + n * 0.7 < 0.96 ? 0.82 : 0],
  tyres: (x, y) => [
    [20, 19, 21],
    (Math.abs(x - 14) < 5 || Math.abs(x - 49) < 5) && hash(x >> 1, y >> 1) > 0.22 && (x + y) % 5 > 0 ? 0.68 * Math.min(1, y / 14, (63 - y) / 14) : 0,
  ],
  cracks: (x, y, r) => [
    [24, 22, 24],
    r < 0.96 &&
    [0, 1, 2, 3, 4, 5].some((k) => {
      const a = k * 1.05 + 0.4
      const [u, v] = [(x - 31.5) * Math.cos(a) + (y - 31.5) * Math.sin(a), (y - 31.5) * Math.cos(a) - (x - 31.5) * Math.sin(a)]

      return u > 0 && Math.abs(v + Math.sin(u / 4 + k) * 3) < 1.1
    })
      ? 0.85
      : 0,
  ],
  papers: (x, y) => {
    const [cx, cy] = [
      Math.floor(x / 13),
      Math.floor(y / 13),
    ]
    const [ix, iy] = [(x % 13) - Math.floor(hash(cx, cy + 5) * 5), (y % 13) - Math.floor(hash(cx, cy + 6) * 4)]
    const sheet = hash(cx, cy) > 0.45 && ix >= 0 && iy >= 0 && ix < 7 && iy < 9

    return [ix > 0 && ix < 6 && iy % 2 === 1 && iy < 8 ? [120, 112, 108] : hash(cx, cy + 9) > 0.8 ? [186, 158, 110] : [206, 198, 182], sheet ? 1 : 0]
  },
  oil: (_x, _y, r, n) => [r + n * 0.4 < 0.5 ? [12, 11, 14] : [26, 22, 30], r + n * 0.75 < 0.94 ? 0.86 : 0],
  shards: (x, y, r) => [hash(x, y) > 0.6 ? [206, 226, 232] : [120, 148, 164], r < 0.96 && hash(x >> 1, (y >> 1) + 40) > 0.8 + r * 0.14 ? 0.9 : 0],
  dirt: (x, y, r, n) => [hash(x, y) > 0.5 ? [84, 72, 62] : [66, 58, 54], step(Math.max(0, 1.1 - r - n * 0.6), 4) * (hash(x >> 1, y >> 1) > 0.3 ? 0.9 : 0.4)],
  cross: (x, y) => [[168, 30, 24], (Math.abs(x - y) < 5 || Math.abs(x + y - 63) < 5) && x > 5 && x < 58 && hash(x, y) > 0.1 ? 0.92 : 0],
  arrow: (x, y) => [
    [196, 188, 168],
    ((Math.abs(x - 31.5) < 4 && y > 22 && y < 60) || (y > 5 && y <= 26 && Math.abs(x - 31.5) < (y - 5) * 0.72)) && hash(x, y) > 0.2 ? 0.8 : 0,
  ],
  rubbish: (x, y, r) => {
    const h = hash(x >> 2, (y >> 2) + 70)

    return [h > 0.94 ? [150, 34, 28] : h > 0.88 ? [196, 186, 166] : h > 0.82 ? [60, 96, 120] : [92, 80, 58], r < 0.96 && h > 0.74 + r * 0.12 ? 1 : 0]
  },
  stripes: (x, y) => [[190, 182, 164], x % 16 < 9 && hash(x, y) > 0.16 ? 0.78 : 0],
}

const atlas = () => {
  const { canvas, ctx } = painter(S * 4, S * 4)
  const image = ctx.createImageData(S * 4, S * 4)
  MARK_KINDS.forEach((kind, k) => {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const n = wrap(x * 2, y * 2, 16, 400 + k) * 0.7 + wrap(x * 2, y * 2, 32, 420 + k) * 0.3
        const [c, a] = PAINT[kind](x, y, Math.hypot(x - 31.5, y - 31.5) / 32, n * 0.6)
        const edge = x === 0 || y === 0 || x === S - 1 || y === S - 1
        const tone = 0.9 + step(hash(x, y + k * 64), 3) * 0.2
        image.data.set([c[0] * tone, c[1] * tone, c[2] * tone, edge && kind !== "stripes" ? 0 : a * 255], (((k >> 2) * S + y) * S * 4 + (k % 4) * S + x) * 4)
      }
    }
  })
  ctx.putImageData(image, 0, 0)

  return crisp(canvas, { colours: true, anisotropy: 8 })
}

export const buildMarks = ({ root, shared }: Context) => {
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const quad = (kind: number, corners: readonly (readonly [number, number, number])[], n: readonly [number, number, number]) => {
    const [u, v] = [(kind % 4) / 4, 1 - (Math.floor(kind / 4) + 1) / 4]
    const at = [
      [u, v],
      [u + 0.25, v],
      [u + 0.25, v + 0.25],
      [u, v + 0.25],
    ]
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[k])
      normal.push(...n)
      uv.push(...at[k])
    }
  }
  let lift = 0
  /** `ground`: follows the slope of the land instead of a flat floor at `y`. */
  const floor = (kind: number, x: number, y: number, z: number, w: number, d: number, yaw: number, ground = false) => {
    const [c, s] = [
      Math.cos(yaw),
      Math.sin(yaw),
    ]
    // Stains that cross lie one above the other.
    const h = y + (lift++ % 9) * 0.0016
    quad(
      kind,
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([a, b]) => {
        const [px, pz] = [x + (a * w * c + b * d * s) / 2, z + (b * d * c - a * w * s) / 2]

        return [px, ground ? heightAt(px, pz) + h - y + 0.125 : h, pz] as const
      }),
      [0, 1, 0],
    )
  }
  for (const p of PLACED) {
    for (const [kind, x, y, z, w, d, yaw, wall] of MODELS[p.model].marks ?? []) {
      const [a, b] = turned(x, z, p.turn)
      if (!wall) floor(kind, p.x + a, p.y + y, p.z + b, w, d, yaw + p.yaw + (p.turn * Math.PI) / 2)
      else {
        const t = (yaw + p.turn) % 4
        const [rx, rz] = turned(1, 0, t)
        const [nx, nz] = turned(0, 1, t)
        quad(
          kind,
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => [p.x + a + (rx * u * w) / 2, p.y + y + (v * d) / 2, p.z + b + (rz * u * w) / 2] as const),
          [nx, 0, nz],
        )
      }
    }
  }
  for (const [kind, x, z, w, d, yaw] of MARKS) floor(MARK_KINDS.indexOf(kind), x, 0, z, w, d, yaw, true)
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  const mesh = new THREE.Mesh(
    g,
    surface(shared, {
      map: atlas(),
      transparent: true,
      depthWrite: false,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -8,
    }),
  )
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  root.add(mesh)
}
