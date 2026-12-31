import { describe, expect, it } from "vitest"

import { Collider } from "@/game/world/collision/collider"
import { ColliderGrid } from "@/game/world/collision/collider-grid"

/** A two-metre box standing on the ground. */
const box = (minx: number, minz: number, maxx = minx + 2, maxz = minz + 2) => new Collider({ minx, maxx, miny: 0, maxy: 2, minz, maxz })

describe("ColliderGrid", () => {
  it("finds what stands around a circle, each box once however many buckets it spans", () => {
    const near = box(0, 0)
    const wide = box(10, 10, 60, 60)
    const far = box(200, 200)
    const grid = new ColliderGrid([near, wide, far])

    const found = grid.near(1, 1, 0.5)
    expect(new Set(found)).toEqual(new Set([near, wide]))
    expect(found).toHaveLength(2)
    expect(new Set(grid.near(205, 205, 1))).toEqual(new Set([far]))
  })

  it("walks the buckets a segment on the ground runs through", () => {
    const start = box(0, 0)
    const way = box(40, 0)
    const past = box(80, 0)
    const beside = box(40, 40)
    const grid = new ColliderGrid([start, way, past, beside])

    expect(new Set(grid.along(0, 1, 1, 0, 50))).toEqual(new Set([start, way]))
    expect(grid.along(0, 1, 0, 1, 5)).toHaveLength(1)
  })

  it("gives back one list, reused by the next query, where nothing stands too", () => {
    const grid = new ColliderGrid([box(100, 100)])

    const first = grid.near(0, 0, 1)
    expect(first).toHaveLength(0)

    // Not a fresh list for each empty bucket: those would be garbage at every step.
    expect(grid.near(-500, -500, 1)).toBe(first)
    expect(grid.along(0, 0, 1, 0, 30)).toBe(first)
    expect(grid.near(101, 101, 1)).toBe(first)
    expect(first).toHaveLength(1)
  })
})
