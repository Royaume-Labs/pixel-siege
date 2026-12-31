import { describe, expect, it } from "vitest"

import { BOSS } from "@/game/data/boss"
import { ZONES } from "@/game/data/kingdom-map"
import { World } from "@/game/world/world"
import { groundHeight, HILL, PLAY } from "@/game/world/royaume/ground"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { planKingdom } from "@/game/world/royaume/plan"

const world = new World({ generator: new KingdomMap() })

world.regenerate("ROYAUME-001")

const hit = (x: number, z: number, radius = 0.4) => world.collideCircle({ x, z }, radius, groundHeight(x, z), 1.78).hit

/** Side of a cell of the walk, in metres. */
const CELL = 1.5
const SIDE = Math.ceil((PLAY * 2) / CELL)

/** Every cell a body can walk to from the spawn. */
const walk = () => {
  const seen = new Uint8Array(SIDE * SIDE)
  const centre = (i: number) => (i + 0.5) * CELL - PLAY
  const cell = (at: number) => Math.floor((at + PLAY) / CELL)
  const queue = [
    [
      cell(world.spawn.x),
      cell(world.spawn.z),
    ],
  ]

  while (queue.length) {
    const [i, j] = queue.pop() as [number, number]

    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ] as const) {
      if (a < 0 || b < 0 || a >= SIDE || b >= SIDE || seen[b * SIDE + a]) {
        continue
      }
      if (hit(centre(a), centre(b))) continue

      seen[b * SIDE + a] = 1
      queue.push([a, b])
    }
  }

  return (x: number, z: number) => seen[cell(z) * SIDE + cell(x)] === 1
}

describe("kingdom map", () => {
  const reached = walk()

  it("is 1.5 km across, with a free spawn", () => {
    expect(world.halfExtent).toBe(PLAY)
    const { x, z } = world.spawn
    expect(hit(x, z, 2)).toBe(false)
  })

  it("is the same from one run to the next", () => {
    expect(planKingdom().props).toEqual(planKingdom().props)
  })

  it("lays ground under the camps of the quarters", () => {
    const { patches } = planKingdom()
    expect(patches.some((patch) => patch.ground === "grass")).toBe(true)
    expect(patches.some((patch) => patch.ground === "dirt")).toBe(true)
  })

  it("lets a body walk from the spawn to every quarter", () => {
    const cut = ZONES.filter(({ rect }) => {
      const [x0, z0, x1, z1] = rect as [number, number, number, number]

      for (let x = x0 + 2; x < x1; x += 4) {
        for (let z = z0 + 2; z < z1; z += 4) if (reached(x, z)) return false
      }

      return true
    })
    expect(cut.map((zone) => zone.name)).toEqual([])
  })

  it("leads up the castle hill to the throne", () => {
    const { x, z } = BOSS.throne
    expect(reached(x, z + 4)).toBe(true)
    expect(groundHeight(x, z)).toBeGreaterThan(HILL.h)
  })

  it("closes the cliffs of the castle hill", () => {
    const at = { x: 60, z: HILL.maxz + 0.5 }
    expect(world.collideCircle(at, 0.4, 0, 1.78).hit).toBe(true)
  })
})
