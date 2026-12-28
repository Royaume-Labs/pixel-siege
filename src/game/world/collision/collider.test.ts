import { describe, expect, it } from "vitest"
import { Collider } from "@/game/world/collision/collider"

const BOX = { minx: 0, maxx: 2, miny: 0, maxy: 1, minz: -1, maxz: 1 }

describe("Collider", () => {
  it("stands and stops bodies unless told otherwise", () => {
    expect(new Collider(BOX)).toMatchObject({ ...BOX, alive: true, solid: true })
    expect(new Collider({ ...BOX, solid: false }).solid).toBe(false)
  })

  it("accepts a flat box, not a broken one", () => {
    expect(() => new Collider({ ...BOX, maxy: 0 })).not.toThrow()
    expect(() => new Collider({ ...BOX, maxx: -1 })).toThrow(RangeError)
    expect(() => new Collider({ ...BOX, minz: NaN })).toThrow(RangeError)
  })
})
