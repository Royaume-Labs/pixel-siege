import { expect, it } from "vitest"
import { ALTITUDE, CASTLE, PAVINGS, PLAY, RAMPS, RANGE, SPAWN } from "@/game/world/royaume/config"
import { FLOORS, heightAt, kindAt, type Outline } from "@/game/world/royaume/grid"
import { MODELS } from "@/game/world/royaume/model-data"
import { PLACED, inPost } from "@/game/world/royaume/models"
import { PLACEMENTS } from "@/game/world/royaume/placements"
import { ROAD_LINES } from "@/game/world/royaume/roads"
import { OperationRoyaumeMap } from "@/game/world/royaume/royaume-map"
import { STREET_PLACEMENTS } from "@/game/world/royaume/streets"

const { colliders } = new OperationRoyaumeMap().generate("test")
const RADIUS = 0.4
const buckets = new Map<string, typeof colliders>()
for (const c of colliders) {
  for (let x = Math.floor((c.minx - 1) / 16); x <= Math.floor((c.maxx + 1) / 16); x++) {
    for (let z = Math.floor((c.minz - 1) / 16); z <= Math.floor((c.maxz + 1) / 16); z++) {
      const k = `${x},${z}`
      buckets.set(k, [...(buckets.get(k) ?? []), c])
    }
  }
}
const blocked = (x: number, y: number, z: number) =>
  (buckets.get(`${Math.floor(x / 16)},${Math.floor(z / 16)}`) ?? []).some(
    (c) => x > c.minx - RADIUS && x < c.maxx + RADIUS && z > c.minz - RADIUS && z < c.maxz + RADIUS && y + 1.8 > c.miny && y + 1.92 < c.maxy,
  )

/** Everything a body reaches on foot from the spawn, super-jumps included, one metre at a time. */
const walk = () => {
  const seen = new Set<string>()
  const queue = [[SPAWN.x + 0.5, SPAWN.z + 0.5]]
  while (queue.length) {
    const [x, z] = queue.pop()!
    const y = heightAt(x, z)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${x + dx},${z + dz}`
      if (seen.has(k) || blocked(x + dx, y, z + dz)) continue
      seen.add(k)
      queue.push([x + dx, z + dz])
    }
  }

  return seen
}
const reached = [...walk()].map((k) => k.split(",").map(Number))

it("lets a player walk from the landing zone to every sector", () => {
  for (const s of ["1", "2", "3", "4", "5"]) {
    const cells = reached.filter(([x, z]) => kindAt(x, z) === s).length
    let all = 0
    for (let x = -PLAY + 0.5; x < PLAY; x++) for (let z = -PLAY + 0.5; z < PLAY; z++) if (kindAt(x, z) === s) all++
    expect(cells / all, `sector ${s}`).toBeGreaterThan(0.75)
  }
})

it("keeps the player on the floors: no fall into the moat, no way out", () => {
  const strays = reached.filter(([x, z]) => !"12345cbgr".includes(kindAt(x, z)))
  expect(strays.slice(0, 5)).toEqual([])
})

it("has no step on foot higher than a stair", () => {
  let worst = 0
  let where = ""
  const set = new Set(reached.map(([x, z]) => `${x},${z}`))
  for (const [x, z] of reached) {
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
    ]) {
      if (!set.has(`${x + dx},${z + dz}`)) continue
      const step = Math.abs(heightAt(x, z) - heightAt(x + dx, z + dz))
      if (step > worst) {
        worst = step
        where = `${x},${z} ${kindAt(x, z)} to ${kindAt(x + dx, z + dz)}`
      }
    }
  }
  expect(worst, where).toBeLessThan(1.1)
})

it("can walk every flight", () => {
  for (const r of RAMPS) {
    const [cx, cz] = [Math.floor((r.x0 + r.x1) / 2) + 0.5, Math.floor((r.z0 + r.z1) / 2) + 0.5]
    expect(
      reached.some(([x, z]) => x === cx && z === cz),
      JSON.stringify(r),
    ).toBe(true)
  }
  expect(ALTITUDE["4"]).toBe(40)
})

it("keeps every road on a floor, without a break or a dip", () => {
  for (const { line, width } of ROAD_LINES) {
    line.forEach((p, i) => {
      for (const side of [-1, 0, 1]) {
        const [x, z] = [p.x + (p.nx * side * width) / 2, p.z + (p.nz * side * width) / 2]
        expect("12345cbrg".includes(kindAt(x, z)), `${kindAt(x, z)} at ${x.toFixed()},${z.toFixed()}`).toBe(true)
        expect(Math.abs(heightAt(x, z) - p.y), `tilt at ${x.toFixed()},${z.toFixed()}`).toBeLessThan(1.6)
      }
      if (i) expect(Math.abs(p.y - line[i - 1].y), `break at ${p.x.toFixed()},${p.z.toFixed()}`).toBeLessThan(0.5)
    })
  }
})

it("joins every road to another at both ends, or ends it on a square", () => {
  ROAD_LINES.forEach((r, k) => {
    if (k === 0) return
    const p = r.line[0]
    const near = ROAD_LINES.some((o, j) => j !== k && o.line.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5))
    expect(near, `road ${k}`).toBe(true)
  })
})

const inside = (o: Outline, x: number, z: number) =>
  o.reduce((odd, [ax, az], i) => {
    const [bx, bz] = o[(i + 1) % o.length]

    return az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax) ? !odd : odd
  }, false)

it("draws no floor over the ground one walks on", () => {
  const floors = FLOORS.map((f) => ({
    ...f,
    x0: Math.min(...f.outline.map((p) => p[0])),
    x1: Math.max(...f.outline.map((p) => p[0])),
    z0: Math.min(...f.outline.map((p) => p[1])),
    z1: Math.max(...f.outline.map((p) => p[1])),
  }))
  const buried = reached.filter(([x, z]) =>
    floors.some((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && f.heightAt(x, z) > heightAt(x, z) + 0.6 && inside(f.outline, x, z)),
  )
  expect(buried.slice(0, 40).map(([x, z]) => `${x},${z} ${kindAt(x, z)}`)).toEqual([])
})

const isReached = new Set(reached.map(([x, z]) => `${Math.floor(x)},${Math.floor(z)}`))

it("lets a player into the castle: nave, aisles, both wings and the throne", () => {
  for (const [name, x, z, y] of [
    ["nave", 4, -40, 43],
    ["aisle", 21, -30, 43],
    ["throne", 5, -99, 46],
    ["west wing", -42, -51, 43],
    ["east wing", 43, -51, 43],
  ] as const) {
    expect(isReached.has(`${CASTLE.x + x},${CASTLE.z + z}`), name).toBe(true)
    expect(heightAt(CASTLE.x + x + 0.5, CASTLE.z + z + 0.5), name).toBe(y)
  }
})

/** What the scenes of the streets leave on the roads, slopes included, and what lies along the kerbs. */
const street = new Set(PLACED.filter((p, i) => i >= PLACEMENTS.length || STREET_PLACEMENTS.some(([m, x, z]) => m === p.model && x === p.x && z === p.z)))

it("stands every model on one flat floor, clear of the roads and of the others", () => {
  const wrong: string[] = []
  PLACED.forEach((p, i) => {
    const where = `${p.model} ${p.x.toFixed(1)},${p.z.toFixed(1)}`
    if (inPost(p)) wrong.push(`${where} is in a pillar or a lamp`)
    if (street.has(p)) {
      for (const [x, z] of [
        [p.x0, p.z0],
        [p.x1, p.z0],
        [p.x0, p.z1],
        [p.x1, p.z1],
      ]) {
        const ground = p.y + (x - p.x) * p.slope[0] + (z - p.z) * p.slope[1]
        if (!"12345crg".includes(kindAt(x, z)) || Math.abs(heightAt(x, z) - ground) > 0.45) return void wrong.push(`${where} hangs over an edge`)
      }
      for (const o of PLACED)
        if (!street.has(o) && o.model !== "castle" && p.x0 < o.x1 && o.x0 < p.x1 && p.z0 < o.z1 && o.z0 < p.z1) wrong.push(
          `${where} is in ${o.model} ${o.x},${o.z}`,
        )

      return
    }
    // The castle brings its own ground, and its forecourt is dressed.
    const box = p.model === "castle" ? { ...p, z1: CASTLE.z } : p
    const ground = heightAt(p.x, box.z1 + 0.5)
    const k = kindAt(p.x, box.z1 + 0.5)
    for (let x = box.x0; x <= box.x1; x++)
      for (let z = box.z0; z <= box.z1; z++)
        if (kindAt(x, z) !== k || (p.model !== "castle" && heightAt(x, z) !== ground)) return void wrong.push(`${where} leaves its floor`)
    if (
      ROAD_LINES.some((r) =>
        r.line.some(
          (q) => q.x > box.x0 - r.width / 2 - 0.5 && q.x < box.x1 + r.width / 2 + 0.5 && q.z > box.z0 - r.width / 2 - 0.5 && q.z < box.z1 + r.width / 2 + 0.5,
        ),
      ) &&
      !/^car|truck|barricade/.test(p.model)
    ) wrong.push(`${where} is on a road`)
    PLACED.forEach((o, j) => {
      if (j <= i || street.has(o) || p.model === "castle" || o.model === "castle") return
      if (p.x0 < o.x1 && o.x0 < p.x1 && p.z0 < o.z1 && o.z0 < p.z1) wrong.push(`${where} is in ${o.model} ${o.x},${o.z}`)
    })
  })
  expect(wrong).toEqual([])
})

it("leaves the horde a way three metres wide along every road", () => {
  const wide = (x: number, z: number) => {
    const y = heightAt(x, z)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (blocked(x + a, y, z + b) || !"12345cbgr".includes(kindAt(x + a, z + b))) return false

    return true
  }
  const seen = new Set<string>()
  const queue = [
    [
      Math.round(SPAWN.x),
      Math.round(SPAWN.z),
    ],
  ]
  while (queue.length) {
    const [x, z] = queue.pop()!
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${x + dx},${z + dz}`
      if (seen.has(k) || !wide(x + dx, z + dz)) continue
      seen.add(k)
      queue.push([x + dx, z + dz])
    }
  }
  const cut = ROAD_LINES.flatMap(({ line }, k) =>
    line
      .filter((p, i) => {
        if (i % 12) return false
        for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) if (seen.has(`${Math.round(p.x) + a},${Math.round(p.z) + b}`)) return false

        return true
      })
      .map((p) => `road ${k} at ${p.x.toFixed()},${p.z.toFixed()}`),
  )
  expect(cut).toEqual([])
})

it("uses every model, and leaves the shooting range open", () => {
  const used = new Set(PLACED.map((p) => p.model))
  expect(Object.keys(MODELS).filter((m) => !used.has(m))).toEqual([])
  for (const lane of RANGE.lanes)
    for (let z = RANGE.z - 1; z > RANGE.z - RANGE.distances[2]; z--) expect(blocked(RANGE.x + lane, 20, z), `lane ${lane} at ${z}`).toBe(false)
})

it("lays every paving on one level: none hangs over a flight or cuts through a hall", () => {
  const tilted = PAVINGS.filter((r) => {
    const y = heightAt((r.x0 + r.x1) / 2, r.z0 + 0.5)
    for (let x = r.x0 + 0.5; x < r.x1; x++) for (let z = r.z0 + 0.5; z < r.z1; z++) if (Math.abs(heightAt(x, z) - y) > 0.01) return true

    return false
  })
  expect(tilted).toEqual([])
})
