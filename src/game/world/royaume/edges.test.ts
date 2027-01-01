import { expect, it } from "vitest"
import { BRIDGE, CLEARING, RAMPS, type Rect } from "@/game/world/royaume/config"
import { heightAt, isWalkable, kindAt } from "@/game/world/royaume/grid"
import { OperationRoyaumeMap } from "@/game/world/royaume/royaume-map"
import { PILLARS, STRETCHES, topOver } from "@/game/world/royaume/ramparts"
import { Walker } from "@/game/world/royaume/walker"

const map = new OperationRoyaumeMap()
const walker = new Walker([...map.generate("edges").colliders, ...map.fixtures.boxes])
const STEP = 1 / 60
const WAYS = Array.from(
  { length: 16 },
  (_, i) =>
    [
      Math.cos((i / 16) * Math.PI * 2),
      Math.sin((i / 16) * Math.PI * 2),
    ] as const,
)

/** Deepest a body went behind the face of a rampart it can see. */
let deepest = 0
const wrong: string[] = []

/** Runs from a place one way, jumping all along, then asks the way out: a body must never leave the floors nor stay caught. */
const push = (x: number, z: number, [dx, dz]: readonly [number, number]) => {
  walker.place(x, z)
  const where = `${x.toFixed(1)},${z.toFixed(1)} towards ${dx.toFixed(1)},${dz.toFixed(1)}`
  for (let t = 0; t < 150; t++) {
    walker.step(STEP, dx, dz, true, t % 50 < 25)
    if (!isWalkable(kindAt(walker.x, walker.z)) || walker.y < heightAt(walker.x, walker.z) - 0.05) return void wrong.push(
      `${where} leaves at ${walker.x.toFixed(1)},${walker.y.toFixed(1)},${walker.z.toFixed(1)}`,
    )
  }
  for (const s of STRETCHES) {
    const top = topOver(s, walker.x, walker.z)
    if (top > walker.y + 1 && walker.y > Math.min(s.footA, s.footB) - 1) deepest = Math.max(
      deepest,
      (walker.x - s.inA[0]) * s.nx + (walker.z - s.inA[1]) * s.nz,
    )
  }
  const [ax, az] = [walker.x, walker.z]
  const free = WAYS.some(([u, v]) => {
    Object.assign(walker, { x: ax, z: az })
    for (let t = 0; t < 30; t++) walker.step(STEP, u, v, false, false)

    return Math.hypot(walker.x - ax, walker.z - az) > 1
  })
  if (!free) wrong.push(`${where} is caught at ${ax.toFixed(1)},${az.toFixed(1)}`)
}

/** Room for the shoulders: a body is never set down in a wall. */
const roomy = (x: number, z: number) =>
  [
    [0.45, 0],
    [-0.45, 0],
    [0, 0.45],
    [0, -0.45],
  ].every(([a, b]) => isWalkable(kindAt(x + a, z + b)))

/** Every 3 m along the four sides of a flight, one metre inside. */
const sides = ({ x0, x1, z0, z1 }: Rect) => {
  const spots: [number, number][] = []
  for (let z = z0 + 1; z < z1; z += 3) spots.push([x0 + 1.4, z], [x1 - 1.4, z])
  for (let x = x0 + 1.4; x < x1; x += 3) spots.push([x, z0 + 1], [x, z1 - 1])

  return spots
}

it("holds a body that runs and jumps at the edges of the bridge, the flights and the clearing", () => {
  wrong.length = 0
  for (const flight of [BRIDGE, ...RAMPS]) for (const [x, z] of sides(flight)) for (const way of WAYS) push(x, z, way)
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const [x, z] = [CLEARING.x + Math.cos(a) * (CLEARING.rx - 4), CLEARING.z + Math.sin(a) * (CLEARING.rz - 4)]
    if (roomy(x, z)) for (const way of WAYS) push(x, z, way)
  }
  expect(wrong.slice(0, 20)).toEqual([])
}, 60000)

it("holds it along every rampart and round every pillar, and lets no eye behind the stone", () => {
  wrong.length = 0
  deepest = 0
  for (const s of STRETCHES) {
    const length = Math.hypot(s.inB[0] - s.inA[0], s.inB[1] - s.inA[1])
    for (let d = 1; d < length; d += 5) {
      const [x, z] = [0, 1].map((k) => s.inA[k] + ((s.inB[k] - s.inA[k]) * d) / length - [s.nx, s.nz][k] * 2)
      if (kindAt(x, z) !== s.floor.kind || !roomy(x, z)) continue
      for (const slide of [-0.7, 0, 0.7]) push(x, z, [s.nx * (1 - Math.abs(slide) * 0.3) - s.nz * slide, s.nz * (1 - Math.abs(slide) * 0.3) + s.nx * slide])
    }
  }
  for (const p of PILLARS) {
    for (const [u, v] of WAYS) {
      const [x, z] = [p.x + u * (p.hx + 2.5), p.z + v * (p.hz + 2.5)]
      if (roomy(x, z)) push(x, z, [-u, -v])
    }
  }
  expect(wrong.slice(0, 20)).toEqual([])
  expect(deepest).toBeLessThan(0.3)
}, 60000)
