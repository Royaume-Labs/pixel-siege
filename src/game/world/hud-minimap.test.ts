import { describe, expect, it } from "vitest"

import { minimapAround, wholeMap } from "@/game/world/hud-minimap"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { GATE, PLAY } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"
import { World } from "@/game/world/world"

const map = mapForMode(DEFAULT_MODE)
const world = new World({ generator: map }).regenerate("minimap")
/** Side of the big map, in its own space. */
const WHOLE = 256
/** A head and a door's height: nothing the player meets starts that far over the ground under it. */
const HEAD_ROOM = 2.2
/** Lower boxes, furniture and props, are left out. */
const WALL_HEIGHT = 2

const whole = wholeMap(world, { x: GATE.x, z: GATE.z }, 0, [], [], [])
const near = (x: number, z: number) => minimapAround(world, { x, z }).walls
const groundUnder = (c: { minx: number; maxx: number; minz: number; maxz: number }) => heightAt((c.minx + c.maxx) / 2, (c.minz + c.maxz) / 2)

describe("the walls of the map on the minimap and the big map", () => {
  it("leaves out the limits nobody sees: no wall of the big map stands outside the playable square", () => {
    // The limits stop bodies and let shots through: drawn, they would frame the map with a line a metre outside it.
    for (const wall of whole.walls) {
      expect(wall.x).toBeGreaterThanOrEqual(0)
      expect(wall.y).toBeGreaterThanOrEqual(0)
      expect(wall.x + wall.width).toBeLessThanOrEqual(WHOLE)
      expect(wall.y + wall.height).toBeLessThanOrEqual(WHOLE)
    }
    expect(whole.walls.length).toBeGreaterThan(100)
    // The four limits of the square are among the boxes, and none of them is a wall.
    const limits = world.colliders.filter((c) => !c.projectile)
    expect(limits.length).toBeGreaterThan(4)
    expect(PLAY).toBe(512)
  })

  it("keeps the parapet one shoots over, and leaves out the lintel over the gate", () => {
    // From under the gate: its parapets are walls to the eye, its lintel is a ceiling.
    const walls = near(GATE.x, GATE.z)
    expect(walls).toContainEqual({ x: 51, y: 80, width: 1, height: 107 })
    expect(walls).not.toContainEqual({ x: 51, y: 59, width: 27, height: 16 })
  })

  it("draws what rises from the ground under the feet of the player, and nothing of what starts above a head", () => {
    const at = map.boss.throne
    const around = world.colliders.filter((c) => c.maxx > at.x - 48 && c.minx < at.x + 48 && c.maxz > at.z - 48 && c.minz < at.z + 48)
    const meets = around.filter((c) => c.projectile && c.maxy - c.miny >= WALL_HEIGHT && c.miny - groundUnder(c) < HEAD_ROOM)
    const ceilings = around.filter((c) => c.maxy - c.miny >= WALL_HEIGHT && c.miny - groundUnder(c) >= HEAD_ROOM)
    // In the nave of the castle: the vaults and the galleries above are left out, the pillars and the walls stay.
    expect(ceilings.length).toBeGreaterThan(4)
    expect(meets.length).toBeGreaterThan(4)
    expect(near(at.x, at.z)).toHaveLength(meets.length)
  })

  it("draws on the big map every box that stops a shot and rises from the ground it stands on, and no other", () => {
    const walls = world.colliders.filter((c) => c.projectile && c.maxy - c.miny >= WALL_HEIGHT && c.miny - groundUnder(c) < HEAD_ROOM)
    const tall = world.colliders.filter((c) => c.maxy - c.miny >= WALL_HEIGHT)

    expect(whole.walls).toHaveLength(walls.length)
    // The map has its ceilings and its limits: a good share of what is tall is not a wall.
    expect(tall.length - walls.length).toBeGreaterThan(500)
  })
})
