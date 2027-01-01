/*
 * What stops bodies and shots, in the shape of the game's `ColliderConfig`.
 * Cells of one height are merged into the longest boxes they allow.
 */
import { BRIDGE, CELL, FOUNDATION_Y, GATE, GRID_HALF, PLAY, PROPS, RANGE } from "@/game/world/royaume/config"
import { N, at, heightAt, isWalkable, isWall, kind, kindAt, wallTop } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"
import { GROWTH, boulders } from "@/game/world/royaume/nature"
import { BRIDGE_PIERS, PILLARS, STRETCHES } from "@/game/world/royaume/ramparts"
import { LAMPS } from "@/game/world/royaume/roads"

export interface ColliderBox {
  minx: number
  maxx: number
  miny: number
  maxy: number
  minz: number
  maxz: number
  /** False for a limit nobody sees: it stops bodies and lets shots through. */
  projectile?: boolean
  tag?: string
}

const edge = (i: number) => i * CELL - GRID_HALF

/** Above whatever a body climbs on: nobody passes over a rampart. */
const SKY = 90

/** A wall by its height, nothing elsewhere. */
const wallClass = (i: number) => (isWall(kind[i]) ? wallTop[i].toFixed(1) : "")

/** Where a floor meets what is not one: bodies stop there, at any height. */
const limitClass = (i: number) => {
  if (isWalkable(kind[i])) return ""
  const beside = [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1]

  return beside.some((j) => kind[j] !== undefined && isWalkable(kind[j])) ? "limit" : ""
}

/** The cells of one class as the longest boxes they allow. */
const merge = (classify: (i: number) => string) => {
  const boxes: (ColliderBox & { of: string })[] = []
  const cls = kind.map((_, i) => classify(i))
  const used = new Uint8Array(N * N)

  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const c = cls[at(ix, iz)]
      if (!c || used[at(ix, iz)]) continue
      const free = (x: number, z: number) => x < N && z < N && !used[at(x, z)] && cls[at(x, z)] === c
      let w = 1
      while (free(ix + w, iz)) w++
      let d = 1
      while (Array.from({ length: w }, (_, k) => free(ix + k, iz + d)).every(Boolean)) d++
      for (let z = iz; z < iz + d; z++) for (let x = ix; x < ix + w; x++) used[at(x, z)] = 1
      boxes.push({ minx: edge(ix), maxx: edge(ix + w), minz: edge(iz), maxz: edge(iz + d), miny: FOUNDATION_Y, maxy: SKY, of: c })
    }
  }

  return boxes
}

/** The cells are steps along a slanted rampart: these fill the nooks they leave behind its face. */
const nooks = (): ColliderBox[] => {
  return STRETCHES.flatMap((s) => {
    const alongX = Math.abs(s.nz) >= Math.abs(s.nx)
    if (Math.abs(s.nx) < 0.02 || Math.abs(s.nz) < 0.02) return []
    const [u, v] = alongX ? [0, 1] : [1, 0]
    const [p, q] = s.inA[u] < s.inB[u] ? [s.inA, s.inB] : [s.inB, s.inA]
    const away = Math.sign(alongX ? s.nz : s.nx)
    const n = Math.ceil(q[u] - p[u])

    return Array.from({ length: n }, (_, k): ColliderBox | null => {
      const [a, b] = [k, k + 1].map((t) => [p[u] + ((q[u] - p[u]) * t) / n, p[v] + ((q[v] - p[v]) * t) / n])
      const face = away > 0 ? Math.max(a[1], b[1]) : Math.min(a[1], b[1])
      const [v0, v1] = away > 0 ? [face, face + 1.6] : [face - 1.6, face]
      const open = [a[0] + 0.05, b[0] - 0.05].some((x) => [v0 + 0.05, (v0 + v1) / 2, v1 - 0.05].some((z) => isWalkable(alongX ? kindAt(x, z) : kindAt(z, x))))
      if (!open) return null
      const [minx, maxx, minz, maxz] = alongX ? [a[0], b[0], v0, v1] : [v0, v1, a[0], b[0]]

      return {
        minx,
        maxx,
        minz,
        maxz,
        miny: Math.min(s.footA, s.footB) - 1,
        maxy: Math.max(s.topA, s.topB),
        projectile: false,
        tag: "limit",
      }
    }).filter((box) => box !== null)
  })
}

export const buildColliders = (): ColliderBox[] => {
  const boxes: ColliderBox[] = [
    ...merge(wallClass).map(({ of, ...box }) => ({ ...box, maxy: Number(of) })),
    ...merge(limitClass).map(({ of: tag, ...box }) => ({ ...box, projectile: false, tag })),
    ...nooks(),
  ]
  for (const p of PILLARS) {
    const box = { minx: p.x - p.hx, maxx: p.x + p.hx, minz: p.z - p.hz, maxz: p.z + p.hz, miny: FOUNDATION_Y }
    boxes.push({ ...box, maxy: p.top, tag: "pillar" }, { ...box, maxy: SKY, projectile: false, tag: "limit" })
  }

  const g = GATE
  boxes.push({ minx: g.x - 10, maxx: g.x + 10, miny: g.clear, maxy: g.clear + 7, minz: g.z - 4, maxz: g.z + 8, tag: "gate-lintel" })
  // The bridge parapets: one shoots over them, nobody jumps them.
  const b = BRIDGE
  for (const x of [b.x0, b.x1 - 0.8]) boxes.push({ minx: x, maxx: x + 0.8, miny: -2, maxy: 1.2, minz: b.z0, maxz: b.z1, tag: "bridge-parapet" })
  for (const { x, z, half, last } of BRIDGE_PIERS)
    boxes.push({ minx: x - half, maxx: x + half, miny: -2, maxy: last ? 3.5 : 1.9, minz: z - half, maxz: z + half, tag: "bridge-pier" })
  // Nobody climbs the parapets: above them the way is shut to bodies alone.
  for (const x of [b.x0 - 1, b.x1 - 0.8]) boxes.push({ minx: x, maxx: x + 1.8, miny: -2, maxy: SKY, minz: b.z0, maxz: b.z1, projectile: false, tag: "limit" })

  for (const p of PROPS)
    boxes.push({ minx: p.x - p.w / 2, maxx: p.x + p.w / 2, miny: p.y ?? -1, maxy: (p.y ?? 0) + p.h, minz: p.z - p.d / 2, maxz: p.z + p.d / 2, tag: p.type })
  for (const p of PLACED) for (const [minx, maxx, miny, maxy, minz, maxz] of p.boxes) boxes.push({ minx, maxx, miny, maxy, minz, maxz, tag: p.model })
  // The bank of the shooting range and the box of its lever.
  const stop = RANGE.z - RANGE.distances[RANGE.distances.length - 1] - 3
  const floor = heightAt(RANGE.x, stop)
  boxes.push({ minx: RANGE.x - 12.4, maxx: RANGE.x + 12.4, miny: floor, maxy: floor + 2.5, minz: stop - 1, maxz: stop + 1, tag: "range-bank" })
  boxes.push({
    minx: RANGE.lever.x - 0.22,
    maxx: RANGE.lever.x + 0.22,
    miny: floor,
    maxy: floor + 0.95,
    minz: RANGE.lever.z - 0.22,
    maxz: RANGE.lever.z + 0.22,
    tag: "range-lever",
  })
  for (const l of LAMPS) boxes.push({ minx: l.x - 0.2, maxx: l.x + 0.2, miny: l.y - 1, maxy: l.y + 5, minz: l.z - 0.2, maxz: l.z + 0.2, tag: "lamp" })

  for (const g of GROWTH) {
    if (g.kind === "rock") {
      for (const r of boulders(g))
        boxes.push({
          minx: r.x - r.size * 0.8,
          maxx: r.x + r.size * 0.8,
          miny: g.y - 1,
          maxy: g.y + r.size * 0.8,
          minz: r.z - r.size * 0.8,
          maxz: r.z + r.size * 0.8,
          tag: "rock",
        })
    } else {
      const r = 0.42 * g.size
      boxes.push({ minx: g.x - r, maxx: g.x + r, miny: g.y - 1, maxy: g.y + 6, minz: g.z - r, maxz: g.z + r, tag: g.kind })
    }
  }

  const e = PLAY
  boxes.push(
    { minx: -e - 4, maxx: -e, miny: FOUNDATION_Y, maxy: 90, minz: -e, maxz: e, projectile: false, tag: "limit" },
    { minx: e, maxx: e + 4, miny: FOUNDATION_Y, maxy: 90, minz: -e, maxz: e, projectile: false, tag: "limit" },
    { minx: -e, maxx: e, miny: FOUNDATION_Y, maxy: 90, minz: -e - 4, maxz: -e, projectile: false, tag: "limit" },
    { minx: -e, maxx: e, miny: FOUNDATION_Y, maxy: 90, minz: e, maxz: e + 4, projectile: false, tag: "limit" },
  )

  return boxes
}
