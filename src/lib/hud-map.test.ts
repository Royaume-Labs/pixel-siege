import { describe, expect, it } from "vitest"
import { projectToMap } from "@/lib/hud-map"

describe("the mini-carte", () => {
  it("keeps the way the player looks up, north when they look north", () => {
    expect(projectToMap(0, -100, 0, 100)).toEqual({ x: 0, y: -1 })
    expect(projectToMap(100, 0, 0, 100)).toEqual({ x: 1, y: 0 })
    expect(projectToMap(0, 100, 0, 100)).toEqual({ x: 0, y: 1 })
    expect(projectToMap(-100, 0, 0, 100)).toEqual({ x: -1, y: 0 })
  })

  it("turns the world under the player: looking east, east is up and south is right", () => {
    expect(projectToMap(100, 0, 90, 100).y).toBeCloseTo(-1)
    expect(projectToMap(100, 0, 90, 100).x).toBeCloseTo(0)
    expect(projectToMap(0, 100, 90, 100).x).toBeCloseTo(1)
  })

  it("measures in shares of what the map shows", () => {
    expect(projectToMap(50, 0, 0, 200).x).toBeCloseTo(0.25)
  })
})
