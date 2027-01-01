/*
 * The outlines read as ground. Every floor is a polygon with its height; they
 * are laid on a grid of 2 m cells that tells floor from rampart, tower, ledge,
 * water and forest, and how high a body stands. The drawing follows the same
 * outlines, so what is seen and what stops a body agree.
 * Pure data: neither Three.js nor the DOM.
 */
import { ALTITUDE, BRIDGE, CELL, CLEARING, CROSSROADS, CROSSROADS_OUTLINE, FOUNDATION_Y, GATE, GRID_HALF, ISLANDS, PARAPET, PATCHES, RAMPS, TOWERS, TOWER_HALF, WALL, type Ramp, type Rect } from "@/game/world/royaume/config"
import { castleRise } from "@/game/world/royaume/castle"
import outlines from "@/game/world/royaume/plan-outlines.json" with { type: "json" }

export type Outline = readonly (readonly [number, number])[]

/** One walkable surface. `kind` is a sector `1`-`4`, the stair landing `5`, `c`rossroads, `r`amp, `b`ridge or clearin`g`. */
export interface Floor {
  kind: string
  outline: Outline
  parapet: number
  heightAt(x: number, z: number): number
}

export const N = (2 * GRID_HALF) / CELL
export const at = (ix: number, iz: number) => iz * N + ix
export const cellOf = (v: number) => Math.floor((v + GRID_HALF) / CELL)
export const centre = (i: number) => (i + 0.5) * CELL - GRID_HALF

export const crossroadsHeight = (z: number) => {
  if (z >= CROSSROADS[0][0]) return CROSSROADS[0][1]

  for (let i = 1; i < CROSSROADS.length; i++) {
    const [z1, h1] = CROSSROADS[i]
    const [z0, h0] = CROSSROADS[i - 1]
    if (z >= z1) return h0 + ((h1 - h0) * (z0 - z)) / (z0 - z1)
  }

  return CROSSROADS[CROSSROADS.length - 1][1]
}

export const rampHeight = (r: Ramp, x: number, z: number) => {
  const t = { n: (r.z1 - z) / (r.z1 - r.z0), s: (z - r.z0) / (r.z1 - r.z0), e: (x - r.x0) / (r.x1 - r.x0), w: (r.x1 - x) / (r.x1 - r.x0) }[r.up]

  return r.from + (r.to - r.from) * Math.min(1, Math.max(0, t))
}

const corners = (r: Rect): Outline => [
  [r.x0, r.z0],
  [r.x1, r.z0],
  [r.x1, r.z1],
  [r.x0, r.z1],
]
const flat = (kind: string, outline: Outline): Floor => ({
  kind,
  outline,
  parapet: PARAPET[kind],
  heightAt: () => ALTITUDE[kind],
})
const clearing: Outline = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2

  return [CLEARING.x + Math.cos(a) * CLEARING.rx, CLEARING.z + Math.sin(a) * CLEARING.rz] as const
})

/** In the order they are laid: a later one covers an earlier one. */
export const FLOORS: readonly Floor[] = [
  flat("g", clearing),
  flat("b", corners(BRIDGE)),
  ...(["1", "2", "3", "4"] as const).map((k) => flat(k, outlines[k] as unknown as Outline)),
  {
    kind: "c",
    outline: CROSSROADS_OUTLINE,
    parapet: PARAPET.c,
    heightAt: (_x, z) => crossroadsHeight(z),
  },
  ...PATCHES.map((p) => flat(p.floor, corners(p))),
  ...RAMPS.map((r): Floor => ({
    kind: "r",
    outline: corners(r),
    parapet: 3,
    heightAt: (x, z) => rampHeight(r, x, z),
  })),
]

/** `#` rampart, `t` tower, `l` ledge, `w` water, `i` rock in the water, `.` outside, else a floor. */
export const kind: string[] = new Array(N * N).fill(".")
const floorOf = new Int16Array(N * N).fill(-1)
/** Top of each wall and tower cell. */
export const wallTop = new Float32Array(N * N)

/** Cells whose centre is inside an outline, row by row. */
const fill = (outline: Outline, visit: (i: number) => void) => {
  for (let iz = 0; iz < N; iz++) {
    const z = centre(iz)
    const cuts: number[] = []
    outline.forEach(([ax, az], k) => {
      const [bx, bz] = outline[(k + 1) % outline.length]
      if (az > z !== bz > z) cuts.push(ax + ((z - az) / (bz - az)) * (bx - ax))
    })
    cuts.sort((a, b) => a - b)
    for (let c = 0; c + 1 < cuts.length; c += 2) {
      for (let ix = Math.max(0, Math.ceil(cellOf(cuts[c] - 1))); ix < N && centre(ix) < cuts[c + 1]; ix++) if (centre(ix) >= cuts[c]) visit(at(ix, iz))
    }
  }
}

const floorHeight = (i: number, x: number, z: number) => FLOORS[floorOf[i]].heightAt(x, z)

const build = () => {
  fill(outlines.moat as unknown as Outline, (i) => (kind[i] = "w"))
  for (const s of ISLANDS) {
    const n = 9
    fill(
      Array.from({ length: n }, (_, k) => [s.x + Math.cos((k / n) * 6.283) * s.r, s.z + Math.sin((k / n) * 6.283) * s.r] as const),
      (i) => (kind[i] = "i"),
    )
  }
  fill(outlines.ledge as unknown as Outline, (i) => (kind[i] = "l"))
  FLOORS.forEach((f, id) => {
    fill(f.outline, (i) => {
      kind[i] = f.kind
      floorOf[i] = id
    })
  })

  // Ramparts: what lies within a wall's thickness of a floor without being one,
  // and the low side of any step between two floors that no flight joins.
  const walls = new Map<number, number>()
  const raise = (i: number, height: number) => walls.set(i, Math.max(walls.get(i) ?? -99, height))
  const reach = WALL / CELL
  const around: [number, number][] = []
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) if ((dx || dz) && Math.hypot(dx, dz) <= reach + 0.5) around.push([dx, dz])

  for (let iz = reach; iz < N - reach; iz++) {
    for (let ix = reach; ix < N - reach; ix++) {
      const i = at(ix, iz)
      if (floorOf[i] < 0) continue
      const x = centre(ix)
      const z = centre(iz)
      const h = floorHeight(i, x, z)
      const f = FLOORS[floorOf[i]]
      for (const [dx, dz] of around) {
        const j = at(ix + dx, iz + dz)
        if (floorOf[j] < 0) {
          if (f.kind !== "g" && f.kind !== "b") raise(j, h + f.parapet)
        } else if (h > floorHeight(j, x + dx * CELL, z + dz * CELL) + 0.35 + 0.72 * Math.hypot(dx, dz)) {
          raise(j, h + f.parapet)
        }
      }
    }
  }
  for (const [i, height] of walls) {
    kind[i] = "#"
    wallTop[i] = height
  }

  for (const t of TOWER_BOXES) {
    if (!t.gate) seat(t.rect)
    let base = -99
    const cells: number[] = []
    fill(corners(t.rect), (i) => {
      const x = centre(i % N)
      if ("rcb".includes(kind[i]) || (Math.abs(x - GATE.x) < 10 && t.rect.z1 > 260)) return
      base = Math.max(base, kind[i] === "#" ? wallTop[i] : floorOf[i] >= 0 ? ALTITUDE[FLOORS[floorOf[i]].kind] + 3 : -99)
      cells.push(i)
    })
    t.top = base + t.rise
    for (const i of cells) {
      kind[i] = "t"
      wallTop[i] = t.top
    }
  }
}

export const isWall = (k: string) => k === "#" || k === "t"
export const isWalkable = (k: string) => k in ALTITUDE || k === "c" || k === "r"

export const kindAt = (x: number, z: number) => {
  const ix = cellOf(x)
  const iz = cellOf(z)

  return ix < 0 || iz < 0 || ix >= N || iz >= N ? "." : kind[at(ix, iz)]
}

/** Moves a tower onto the nearest rampart where it blocks no way. */
const seat = (r: Rect) => {
  const x = (r.x0 + r.x1) / 2
  const z = (r.z0 + r.z1) / 2
  let best = Infinity
  let to: [number, number] = [x, z]
  for (let i = 0; i < N * N; i++) {
    if (kind[i] !== "#") continue
    const cx = centre(i % N) - 1
    const cz = centre(Math.floor(i / N)) - 1
    const d = Math.hypot(cx - x, cz - z)
    if (d >= best || d > 60) continue
    let clear = true
    for (let dz = -12; dz <= 12 && clear; dz += CELL) for (let dx = -12; dx <= 12; dx += CELL) if ("rcb5".includes(kindAt(cx + dx, cz + dz))) clear = false
    if (clear) {
      best = d
      to = [cx, cz]
    }
  }
  Object.assign(r, { x0: to[0] - TOWER_HALF, x1: to[0] + TOWER_HALF, z0: to[1] - TOWER_HALF, z1: to[1] + TOWER_HALF })
}

/** The towers, with the top they got from the rampart they stand on. */
export const TOWER_BOXES: {
  rect: Rect
  rise: number
  top: number
  gate: boolean
}[] = [
  ...TOWERS.map(([x, z]) => ({
    rect: { x0: x - TOWER_HALF, x1: x + TOWER_HALF, z0: z - TOWER_HALF, z1: z + TOWER_HALF },
    rise: 8,
    top: 0,
    gate: false,
  })),
  ...[-1, 1].map((side) => {
    const x = GATE.x + side * 19

    return {
      rect: { x0: x - 9, x1: x + 9, z0: GATE.z - 8, z1: GATE.z + 12 },
      rise: 14,
      top: 0,
      gate: true,
    }
  }),
]

build()

/** Ground under a point: what the game asks at every step. Off the floors nobody stands. */
export const heightAt = (x: number, z: number) => {
  const ix = cellOf(x)
  const iz = cellOf(z)
  if (ix < 0 || iz < 0 || ix >= N || iz >= N) return 0
  const i = at(ix, iz)

  return floorOf[i] < 0 ? FOUNDATION_Y : floorHeight(i, x, z) + (kind[i] === "4" ? castleRise(x, z) : 0)
}

/** Distance in metres from every cell to the nearest that answers, and which one it is. */
export const spread = (seed: (k: string, i: number) => boolean) => {
  const distance = new Float32Array(N * N).fill(1e9)
  const from = new Int32Array(N * N)
  for (let i = 0; i < N * N; i++) {
    if (seed(kind[i], i)) {
      distance[i] = 0
      from[i] = i
    }
  }
  const relax = (i: number, j: number, cost: number) => {
    if (distance[j] + cost < distance[i]) {
      distance[i] = distance[j] + cost
      from[i] = from[j]
    }
  }
  const D = CELL * Math.SQRT2
  for (let z = 1; z < N - 1; z++) {
    for (let x = 1; x < N - 1; x++) {
      const i = at(x, z)
      relax(i, i - 1, CELL)
      relax(i, i - N, CELL)
      relax(i, i - N - 1, D)
      relax(i, i - N + 1, D)
    }
  }
  for (let z = N - 2; z > 0; z--) {
    for (let x = N - 2; x > 0; x--) {
      const i = at(x, z)
      relax(i, i + 1, CELL)
      relax(i, i + N, CELL)
      relax(i, i + N + 1, D)
      relax(i, i + N - 1, D)
    }
  }

  return { distance, from }
}

export const FLAT: readonly [number, number] = [0, 0]
/** Rise of the ground per metre along x and z, over the length of a car. */
export const slopeAt = (x: number, z: number): readonly [number, number] => [
  (heightAt(x + 1.5, z) - heightAt(x - 1.5, z)) / 3,
  (heightAt(x, z + 1.5) - heightAt(x, z - 1.5)) / 3,
]
