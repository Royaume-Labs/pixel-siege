/*
 * The ramparts as stretches of wall: each follows the outline of the floor it
 * guards and opens where one walks through. Where a stretch ends in the open a
 * pillar stands, so that no wall stops dead. Drawing and colliders both read it.
 */
import { BRIDGE, CROSSROADS, WALL } from "@/game/world/royaume/config"
import { FLOORS, TOWER_BOXES, heightAt, isWalkable, isWall, kindAt, type Floor, type Outline } from "@/game/world/royaume/grid"

export type Point = readonly [x: number, z: number]

/** A straight stretch from A to B, its inner face on the floor's outline. */
export interface Stretch {
  floor: Floor
  inA: Point
  inB: Point
  outA: Point
  outB: Point
  nx: number
  nz: number
  /** Height of the floor, then of the top, at both ends. */
  footA: number
  footB: number
  topA: number
  topB: number
  /** Metres along the outline where it starts, for the courses of the stone. */
  u0: number
  /** Nothing carries the wall on past this end. */
  endA: boolean
  endB: boolean
}

export interface Pillar {
  x: number
  z: number
  hx: number
  hz: number
  top: number
}

/** Signed area: positive when the outline turns from +x to +z. */
const area = (o: Outline) => o.reduce((s, [x, z], i) => s + x * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * z, 0) / 2
const mix = (a: Point, b: Point, s: number): Point => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]

/** Where `on` holds along `parts` steps, as spans from 0 to 1. */
export const runs = (parts: number, on: (k: number) => boolean) => {
  const found: [number, number][] = []
  let from = -1
  for (let k = 0; k <= parts; k++) {
    const holds = k < parts && on(k)
    if (holds && from < 0) from = k
    if (!holds && from >= 0) {
      found.push([from / parts, k / parts])
      from = -1
    }
  }

  return found
}

const stretches = (f: Floor): Stretch[] => {
  const o = area(f.outline) < 0 ? f.outline : [...f.outline].reverse()
  const n = o.length
  const normal = (i: number) => {
    const [ax, az] = o[i % n]
    const [bx, bz] = o[(i + 1) % n]
    const l = Math.hypot(bx - ax, bz - az)

    return [-(bz - az) / l, (bx - ax) / l] as const
  }
  // Outer corners: the two outer faces meet on the bisector.
  const outer = o.map(([x, z], i): Point => {
    const [ax, az] = normal(i + n - 1)
    const [bx, bz] = normal(i)
    const k = WALL / Math.max(0.45, 1 + ax * bx + az * bz)

    return [x + (ax + bx) * k, z + (az + bz) * k]
  })

  /** Where each side of the outline carries a wall, from 0 to 1 along it. */
  const sections = o.map((a, i) => {
    const b = o[(i + 1) % n]
    const [nx, nz] = normal(i)
    const parts = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5))
    const stands = (k: number) => {
      const [x, z] = mix(a, b, (k + 0.5) / parts)

      return isWall(kindAt(x + nx * 2, z + nz * 2)) || (k === 0 || k === parts - 1 ? isWall(kindAt(x + nx * 3.4, z + nz * 3.4)) : false)
    }

    return runs(parts, stands)
  })

  return sections.flatMap((list, i) =>
    list.flatMap(([from0, to1]) => {
      const [a, b] = [o[i], o[(i + 1) % n]]
      const [nx, nz] = normal(i)
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      const openA = from0 > 0 || !sections[(i + n - 1) % n].some((s) => s[1] === 1)
      const openB = to1 < 1 || !sections[(i + 1) % n].some((s) => !s[0])
      // A mere stub keeps to its place: the pillar will wrap it.
      const long = (to1 - from0) * length > 6
      const onWall = (s: number) => {
        const [x, z] = mix(a, b, s)
        const under = kindAt(x + nx * 0.6, z + nz * 0.6)

        return isWall(kindAt(x + nx * 2, z + nz * 2)) && (!isWalkable(under) || under === f.kind) && !(long && isWalkable(kindAt(x + nx * 3.8, z + nz * 3.8)))
      }
      // An open end draws back until it no longer juts over a way.
      let [s0, s1] = [from0, to1]
      while (openA && s0 < s1 && !onWall(s0 + 0.2 / length)) s0 += 0.25 / length
      while (openB && s0 < s1 && !onWall(s1 - 0.2 / length)) s1 -= 0.25 / length
      if ((s1 - s0) * length < 0.5) return []
      // The crossroads climbs: its walls bend where the road does.
      const bends =
        f.kind === "c"
          ? CROSSROADS.map(([z]) => (z - a[1]) / (b[1] - a[1]))
              .filter((s) => s > s0 + 1e-4 && s < s1 - 1e-4)
              .sort((p, q) => p - q)
          : []
      const breaks = [s0, ...bends, s1]
      // An open end is cut square; at a corner the two walls share the bisector.
      const out = (s: number): Point => {
        if (!s && !openA) return outer[i]
        if (s === 1 && !openB) return outer[(i + 1) % n]
        const [x, z] = mix(a, b, s)

        return [x + nx * WALL, z + nz * WALL]
      }

      return breaks.slice(1).map((to, k): Stretch => {
        const from = breaks[k]
        const [inA, inB] = [
          mix(a, b, from),
          mix(a, b, to),
        ]
        const [footA, footB] = [
          f.heightAt(...inA),
          f.heightAt(...inB),
        ]

        return {
          floor: f,
          inA,
          inB,
          outA: out(from),
          outB: out(to),
          nx,
          nz,
          footA,
          footB,
          topA: footA + f.parapet,
          topB: footB + f.parapet,
          u0: length * from,
          endA: !k && openA,
          endB: k === breaks.length - 2 && openB,
        }
      })
    }),
  )
}

export const STRETCHES: readonly Stretch[] = FLOORS.filter((f) => f.kind !== "g" && f.kind !== "b").flatMap(stretches)

/** Height of a stretch over a point, or -Infinity beside it. `margin` widens it. */
export const topOver = (s: Stretch, x: number, z: number, margin = 0) => {
  const [dx, dz] = [s.inB[0] - s.inA[0], s.inB[1] - s.inA[1]]
  const l = Math.hypot(dx, dz)
  const along = ((x - s.inA[0]) * dx + (z - s.inA[1]) * dz) / l
  const across = (x - s.inA[0]) * s.nx + (z - s.inA[1]) * s.nz
  if (across < -margin || across > WALL + margin) return -Infinity
  // The ends lean with the corners.
  const lean = (p: Point, q: Point) => (((q[0] - p[0]) * dx + (q[1] - p[1]) * dz) / l) * (across / WALL)
  if (along < lean(s.inA, s.outA) - margin || along > l + lean(s.inB, s.outB) + margin) return -Infinity

  return s.topA + (s.topB - s.topA) * Math.min(1, Math.max(0, along / l))
}

/** What a pillar shows on each side of the wall it ends. */
const LIP = 0.4
const DEPTH = 3.6

export const PILLARS: readonly Pillar[] = (() => {
  const ends = STRETCHES.flatMap((s) => {
    const l = Math.hypot(s.inB[0] - s.inA[0], s.inB[1] - s.inA[1])
    const [dx, dz] = [(s.inB[0] - s.inA[0]) / l, (s.inB[1] - s.inA[1]) / l]

    return (
      [
        [s.endA, s.inA, s.outA, s.topA, -1],
        [s.endB, s.inB, s.outB, s.topB, 1],
      ] as const
    ).flatMap(([open, p, q, top, way]) => {
      const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      const [bx, bz] = [x + dx * way * 0.8, z + dz * way * 0.8]
      // A higher floor, a tower or another wall as high already swallows this end.
      const lost =
        heightAt(bx, bz) > top - 0.5 ||
        TOWER_BOXES.some(({ rect: r }) => x > r.x0 - 1 && x < r.x1 + 1 && z > r.z0 - 1 && z < r.z1 + 1) ||
        STRETCHES.some((o) => o !== s && topOver(o, bx, bz) >= top - 0.1 && topOver(o, x, z) >= top - 0.1)

      // The pillar sits on the wall, its face past the last cell that stops a body.
      let past = 0
      while (
        past < 4 &&
        [0.25, 0.75].some((s) => {
          const [u, v] = mix(p, q, s)

          return kindAt(u + dx * way * (past + 0.4), v + dz * way * (past + 0.4)) === "#"
        })
      )
        past += 0.5
      const along = (v: Point, by: number): Point => [v[0] + dx * way * by, v[1] + dz * way * by]

      return open && !lost
        ? [
            {
              x,
              z,
              top,
              corners: [p, q].flatMap((v) => [
                along(v, past),
                along(v, past - Math.min(DEPTH, l)),
              ]),
            },
          ]
        : []
    })
  })
  const groups: (typeof ends)[] = []
  for (const e of ends) {
    const near = groups.find((g) => g.some((o) => Math.hypot(o.x - e.x, o.z - e.z) < 5.5))
    if (near) near.push(e)
    else groups.push([e])
  }

  return groups.map((g) => {
    const [xs, zs] = [0, 1].map((k) => g.flatMap((e) => e.corners.map((c) => c[k])))
    const [x0, x1, z0, z1] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...zs),
      Math.max(...zs),
    ]

    return {
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      hx: (x1 - x0) / 2 + LIP,
      hz: (z1 - z0) / 2 + LIP,
      top: Math.max(...g.map((e) => e.top)) + 1.5,
    }
  })
})()

/** The square piers of the bridge parapets: one over each pillar in the water, a stouter pair at the end. */
export const BRIDGE_SPANS = { count: 4, pier: 5, end: BRIDGE.z1 - 4 }
export const BRIDGE_SPAN = (BRIDGE_SPANS.end - BRIDGE.z0 - BRIDGE_SPANS.pier * (BRIDGE_SPANS.count - 1)) / BRIDGE_SPANS.count
export const BRIDGE_PIERS: readonly {
  x: number
  z: number
  half: number
  last: boolean
}[] = [BRIDGE.x0 + 0.4, BRIDGE.x1 - 0.4].flatMap((x) => [
  ...[1, 2, 3].map((k) => ({ x, z: BRIDGE.z0 + k * (BRIDGE_SPAN + BRIDGE_SPANS.pier) - BRIDGE_SPANS.pier / 2, half: 0.7, last: false })),
  { x, z: BRIDGE.z1 - 0.9, half: 0.9, last: true },
])
