/* The models as the map sees them: their boxes turned and set down where they stand. */
import { BLOCKS, PAVINGS, RAMPS, RANGE, type Rect } from "@/game/world/royaume/config"
import { FLAT, heightAt, isWalkable, kindAt, slopeAt } from "@/game/world/royaume/grid"
import { COS, MODELS, SIN, turned } from "@/game/world/royaume/model-data"
import { seeded } from "@/game/world/royaume/noise"
import { CLUTTER, LOOSE, PLACEMENTS, type Placement } from "@/game/world/royaume/placements"
import { PILLARS } from "@/game/world/royaume/ramparts"
import { LAMPS, ROAD_LINES } from "@/game/world/royaume/roads"

export interface Placed extends Rect {
  model: string
  x: number
  y: number
  z: number
  turn: number
  /** Radians added to the turn, for what a crash left askew. */ yaw: number
  /** Rise of the ground per metre along x and z, for what stands on a slope. */ slope: readonly [number, number]
  boxes: number[][]
}

/** Whatever is big enough to have a pavement of its own. */
const isBuilding = (p: Placed) => {
  return p.model !== "castle" && (p.x1 - p.x0) * (p.z1 - p.z0) > 90 && !/^bus|^rubble/.test(p.model)
}

const place = ([model, x, z, turn, yaw = 0]: Placement): Placed => {
  const y = heightAt(x, z) - (model === "castle" ? 3 : 0)
  const slope = "cr".includes(kindAt(x, z)) ? slopeAt(x, z) : FLAT
  const [c, s] = [
    Math.cos(yaw),
    Math.sin(yaw),
  ]
  const boxes = MODELS[model].boxes.map(([x0, x1, y0, y1, z0, z1]) => {
    // Askew, a box keeps straight sides: it grows by as little as holds it.
    const [mx, mz, hx, hz] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2]
    const [px, pz] = [mx * c + mz * s, mz * c - mx * s]
    const [ex, ez] = [hx * Math.abs(c) + hz * Math.abs(s), hx * Math.abs(s) + hz * Math.abs(c)]
    const [ax, az] = turned(px - ex, pz - ez, turn)
    const [bx, bz] = turned(px + ex, pz + ez, turn)

    const lean = (slope[0] * (ax + bx) + slope[1] * (az + bz)) / 2

    return [x + Math.min(ax, bx), x + Math.max(ax, bx), y + lean + y0, y + lean + y1, z + Math.min(az, bz), z + Math.max(az, bz)]
  })
  // What has no box takes a little room all the same.
  const least = (k: number, or: number) => Math.min(or, ...boxes.map((b) => b[k]))
  const most = (k: number, or: number) => Math.max(or, ...boxes.map((b) => b[k]))
  const none = boxes.length ? 1e9 : 0.6

  return {
    model,
    x,
    y,
    z,
    turn,
    yaw,
    slope,
    boxes,
    x0: boxes.length ? least(0, 1e9) : x - none,
    x1: boxes.length ? most(1, -1e9) : x + none,
    z0: boxes.length ? least(4, 1e9) : z - none,
    z1: boxes.length ? most(5, -1e9) : z + none,
  }
}

/** Whether a thing would stand in one of the pillars that end the ramparts, or in a street lamp. */
export const inPost = (p: Rect) =>
  PILLARS.some((o) => o.x - o.hx < p.x1 && o.x + o.hx > p.x0 && o.z - o.hz < p.z1 && o.z + o.hz > p.z0) ||
  LAMPS.some((l) => l.x > p.x0 - 0.3 && l.x < p.x1 + 0.3 && l.z > p.z0 - 0.3 && l.z < p.z1 + 0.3)

/** What stands at the edge of a street. */
const KERB = ["bin-full", "bin-over", "rubble-small", "luggage", "bin-full", "sign-torn", "sign-way", "bin-over", "luggage", "sign-stop"]

/** Adds the clutter wherever it fits: on one flat floor, off the roads, off what already stands. */
const strew = (placed: Placed[]) => {
  const random = seeded(31)
  // Nothing falls in front of a door that opens.
  const doors = placed.flatMap((p) =>
    (MODELS[p.model].doors ?? [])
      .filter((d) => d[1] < 1)
      .map(([x, , z]) => {
        const [u, v] = turned(x, z, p.turn)

        return {
          x: p.x + u,
          z: p.z + v,
        }
      }),
  )
  const shuts = (p: Placed) => doors.some((d) => d.x > p.x0 - 2.5 && d.x < p.x1 + 2.5 && d.z > p.z0 - 2.5 && d.z < p.z1 + 2.5)
  const line = ROAD_LINES.flatMap((r) => r.line.filter((_, i) => i % 3 === 0).map((p) => ({ x: p.x, z: p.z, r: r.width / 2 + 2 })))
  // The courts of the town are paved, and littered all the same.
  const yards = [
    ...PAVINGS.filter((p) => !(p.with === "asphalt" && BLOCKS.some((b) => p.x0 >= b.x0 && p.x1 <= b.x1 && p.z0 >= b.z0 && p.z1 <= b.z1))),
    { x0: RANGE.x - 15, x1: RANGE.x + 15, z0: RANGE.z - 38, z1: RANGE.z + 10 },
  ]
  const fits = (p: Placed, margin: number) => {
    const [x0, x1, z0, z1] = [p.x0 - margin, p.x1 + margin, p.z0 - margin, p.z1 + margin]
    if (inPost(p)) return false
    const k = kindAt(p.x, p.z)
    for (const x of [x0 - 1, p.x, x1 + 1]) for (const z of [z0 - 1, p.z, z1 + 1]) if (kindAt(x, z) !== k || heightAt(x, z) !== heightAt(p.x, p.z)) return false
    if (line.some((q) => q.x > x0 - q.r && q.x < x1 + q.r && q.z > z0 - q.r && q.z < z1 + q.r)) return false
    if (RAMPS.some((r) => r.x0 - 8 < x1 && r.x1 + 8 > x0 && r.z0 - 8 < z1 && r.z1 + 8 > z0)) return false
    if (yards.some((y) => y.x0 < x1 && y.x1 > x0 && y.z0 < z1 && y.z1 > z0)) return false

    return !placed.some((o) => o.x0 < x1 && o.x1 > x0 && o.z0 < z1 && o.z1 > z0)
  }
  // The outskirts: each thing slides to the nearest place that holds it, or stays away.
  const holds = (p: Placed) => {
    const k = kindAt(p.x, p.z)
    if (!isWalkable(k) || inPost(p)) return false
    for (const x of [p.x0 - 0.5, p.x, p.x1 + 0.5]) for (const z of [p.z0 - 0.5, p.z, p.z1 + 0.5]) if (kindAt(x, z) !== k || heightAt(x, z) !== p.y) return false
    if (line.some((q) => q.x > p.x0 - q.r + 1 && q.x < p.x1 + q.r - 1 && q.z > p.z0 - q.r + 1 && q.z < p.z1 + q.r - 1)) return false

    return !placed.some((o) => o.x0 < p.x1 + 0.4 && o.x1 > p.x0 - 0.4 && o.z0 < p.z1 + 0.4 && o.z1 > p.z0 - 0.4)
  }
  for (const [model, x, z, turn, yaw] of LOOSE) {
    for (let i = 0; i < 90; i++) {
      const [far, a] = [Math.sqrt(i) * 1.1, i * 2.4]
      const p = place([model, x + Math.cos(a) * far, z + Math.sin(a) * far, turn, yaw])
      if (!holds(p)) continue
      placed.push(p)
      break
    }
  }
  // Bins and rubble along the kerbs, where the doors stay clear.
  for (const { line, width } of ROAD_LINES) {
    for (let i = 4; i < line.length; i += 5) {
      if (random() < 0.35) continue
      const q = line[i]
      const off = (random() < 0.5 ? -1 : 1) * (width / 2 + 1.7)
      const [x, z] = [q.x + q.nx * off, q.z + q.nz * off]
      if (!isWalkable(kindAt(x, z)) || "bg".includes(kindAt(x, z)) || LAMPS.some((l) => Math.hypot(l.x - x, l.z - z) < 1.9)) continue
      const along = Math.abs(q.nz) > 0.7 ? 0 : 1
      const p = place([KERB[Math.floor(random() * KERB.length)], x, z, along + 2 * Math.floor(random() * 2), (random() - 0.5) * 0.5])
      const ends = [
        [p.x0, p.z0],
        [p.x1, p.z0],
        [p.x0, p.z1],
        [p.x1, p.z1],
      ]
      if (
        inPost(p) ||
        shuts(p) ||
        ends.some(([a, b]) => !isWalkable(kindAt(a, b)) || Math.abs(heightAt(a, b) - p.y - (a - x) * p.slope[0] - (b - z) * p.slope[1]) > 0.3)
      ) continue
      if (ROAD_LINES.some((r) => r.line.some((o) => Math.hypot(o.x - x, o.z - z) < r.width / 2 + 1.1))) continue
      if (!placed.some((o) => o.x0 < p.x1 + 0.4 && o.x1 > p.x0 - 0.4 && o.z0 < p.z1 + 0.4 && o.z1 > p.z0 - 0.4)) placed.push(p)
    }
  }
  const drop = (x: number, z: number, margin: number) => {
    const list = CLUTTER[kindAt(x, z)]
    if (!list) return
    const p = place([list[Math.floor(random() * list.length)], x, z, Math.floor(random() * 4)])
    if (!shuts(p) && fits(p, margin)) placed.push(p)
  }

  for (const b of placed.filter(isBuilding)) {
    // Against the back and the sides: the front keeps its door clear.
    for (let i = 0; i < 9; i++) {
      const [s, far] = [random() * 2 - 1, 1.8 + random() * 2.2]
      const side = (b.turn + 1 + (i % 3)) % 4
      const [u, v] =
        side % 2
          ? [Math.sign(SIN[side]) * ((b.x1 - b.x0) / 2 + far), (s * (b.z1 - b.z0)) / 2]
          : [(s * (b.x1 - b.x0)) / 2, COS[side] * ((b.z1 - b.z0) / 2 + far)]
      drop((b.x0 + b.x1) / 2 + u, (b.z0 + b.z1) / 2 + v, 0.5)
    }
  }
  return placed
}

export const PLACED: readonly Placed[] = strew(PLACEMENTS.map(place))

/** The pavement around the buildings. */
export const APRONS: readonly Rect[] = PLACED.filter(isBuilding).map((p) => ({ x0: p.x0 - 2.4, x1: p.x1 + 2.4, z0: p.z0 - 2.4, z1: p.z1 + 2.4 }))

const covered = new Set<string>()
for (const r of [...APRONS, ...PAVINGS, ...PLACED])
  for (let x = Math.floor(r.x0); x <= r.x1; x++) for (let z = Math.floor(r.z0); z <= r.z1; z++) covered.add(`${x},${z}`)
/** Nothing grows here. */
export const isCovered = (x: number, z: number) => covered.has(`${Math.floor(x)},${Math.floor(z)}`)
