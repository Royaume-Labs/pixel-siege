/* Centre lines of the roads and the lamps that border them. */
import { ROADS, SIDE_STEPS } from "@/game/world/royaume/config"
import { heightAt, isWalkable, kindAt } from "@/game/world/royaume/grid"

export interface RoadPoint {
  x: number
  z: number
  y: number
  nx: number
  nz: number
  s: number
}

/** A smooth line through its control points, one point per metre. */
export const roadLine = (points: readonly (readonly [number, number])[]): RoadPoint[] => {
  const raw: [number, number][] = []
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]
    const p2 = points[i + 1]
    const p0 = points[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]]
    const p3 = points[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]]
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]))
    for (let k = 0; k < steps + (i === points.length - 2 ? 1 : 0); k++) {
      const t = k / steps
      const c = (a: number, b: number, d: number, e: number) =>
        0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)
      raw.push([
        c(p0[0], p1[0], p2[0], p3[0]),
        c(p0[1], p1[1], p2[1], p3[1]),
      ])
    }
  }
  let s = 0

  return raw.map(([x, z], i) => {
    const [ax, az] = raw[Math.max(0, i - 1)]
    const [bx, bz] = raw[Math.min(raw.length - 1, i + 1)]
    const l = Math.hypot(bx - ax, bz - az)
    if (i) s += Math.hypot(x - ax, z - az)

    return {
      x,
      z,
      y: heightAt(x, z),
      nx: -(bz - az) / l,
      nz: (bx - ax) / l,
      s,
    }
  })
}

export const ROAD_LINES = ROADS.map((r) => ({ width: r.width, line: roadLine(r.points) }))

const straight = (line: readonly RoadPoint[], i: number, along: "nx" | "nz") => Math.abs(line[i][along]) > 0.995
/** The squares where a street along x meets one along z: centre, width along x and depth along z. */
export const CROSSINGS: readonly {
  x: number
  z: number
  w: number
  d: number
}[] = ROAD_LINES.flatMap((a) =>
  ROAD_LINES.flatMap((b) => {
    const i = a.line.findIndex(
      (p, k) => straight(a.line, k, "nz") && b.line.some((q, j) => straight(b.line, j, "nx") && Math.hypot(p.x - q.x, p.z - q.z) < 0.75),
    )
    if (i < 0 || a === b) return []
    const p = a.line[i]
    const q = b.line.reduce((m, c) => (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? c : m))

    return [{ x: q.x, z: p.z, w: b.width, d: a.width }]
  }),
)

const onRoad = (x: number, z: number, margin: number) => ROAD_LINES.some((r) => r.line.some((p) => Math.hypot(p.x - x, p.z - z) < r.width / 2 + margin))
const onSteps = (x: number, z: number) => SIDE_STEPS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)

/** Street lamps on alternate sides, wherever the ground is a floor and no road passes. */
export const LAMPS: readonly {
  x: number
  y: number
  z: number
  turn: number
}[] = ROAD_LINES.flatMap(({ width, line }) => {
  const found: {
    x: number
    y: number
    z: number
    turn: number
  }[] = []
  for (let i = 12, side = 1; i < line.length; i += 24, side = -side) {
    const p = line[i]
    const off = side * (width / 2 + 2.2)
    const x = p.x + p.nx * off
    const z = p.z + p.nz * off
    if (!isWalkable(kindAt(x, z)) || "rb".includes(kindAt(x, z)) || onSteps(x, z) || onRoad(x, z, 1)) continue
    found.push({ x, y: heightAt(x, z), z, turn: Math.atan2(-p.nx * side, -p.nz * side) })
  }

  return found
})
