import { expect, it } from "vitest"
import { Gait, SOURCES, airAt, findWater, pickSources, surfaceAt, throughWalls } from "@/game/systems/audio/royaume/places"
import { NAVE, OUTSIDE, roomAt } from "@/game/world/royaume/rooms"
import { BRIDGE, CASTLE, SPAWN } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"

const EYE = 1.64
const ear = (x: number, z: number) => ({ x, y: heightAt(x, z) + EYE, z })
const diner = PLACED.find((p) => p.model === "city-diner")!
const homes = PLACED.find((p) => p.model === "city-homes-a")!

it("knows what is under a roof", () => {
  expect(PLACED[roomAt(diner.x, diner.y + EYE, diner.z)].model).toBe("city-diner")
  expect(roomAt(diner.x, diner.y + 30, diner.z), "above the roof").toBe(OUTSIDE)
  expect(roomAt(CASTLE.x, heightAt(CASTLE.x, CASTLE.z - 40) + EYE, CASTLE.z - 40)).toBe(NAVE)
  expect(roomAt(CASTLE.x, heightAt(CASTLE.x, CASTLE.z + 10) + EYE, CASTLE.z + 10), "the steps of the castle").toBe(OUTSIDE)
  expect(roomAt(SPAWN.x, EYE, SPAWN.z)).toBe(OUTSIDE)
})

it("knows what the feet tread on", () => {
  const under = (x: number, z: number) => surfaceAt(x, heightAt(x, z), z)
  expect(under(diner.x, diner.z)).toBe("tile")
  expect(under(homes.x, homes.z)).toBe("wood")
  expect(under(CASTLE.x, CASTLE.z - 40)).toBe("stone")
  expect(under(150, 13), "the main street").toBe("asphalt")
  expect(under(-32, 178), "the market square").toBe("stone")
  expect(under(SPAWN.x + 40, SPAWN.z), "the clearing").toBe("grass")
})

it("hears the nearest sources, few of each kind, less through a wall", () => {
  const at = ear(diner.x, diner.z)
  const room = roomAt(at.x, at.y, at.z)
  const heard = pickSources(SOURCES, at, room, 9, new Set())
  expect(heard.length).toBeLessThanOrEqual(9)
  expect(heard.some((s) => s.kind === "neon" && s.room === room)).toBe(true)
  for (const kind of new Set(heard.map((s) => s.kind))) expect(heard.filter((s) => s.kind === kind).length).toBeLessThanOrEqual(3)
  expect(throughWalls(room, OUTSIDE)).toBeLessThan(1)
  expect(pickSources(SOURCES, { x: 0, y: 5000, z: 0 }, OUTSIDE, 9, new Set())).toEqual([])
})

it("finds the moat from the bridge, and none from the middle of the town", () => {
  const water = { x: 0, y: 0, z: 0 }
  expect(findWater(ear(BRIDGE.x0 + 10, 340), water, 60)).toBe(true)
  expect(water.y).toBeLessThan(0)
  expect(findWater(ear(200, 13), water, 60)).toBe(false)
})

it("blows harder up at the castle, and is pressed between ramparts", () => {
  expect(airAt(CASTLE.x, 42, CASTLE.z + 30).high).toBeGreaterThan(airAt(-32, 1.6, 178).high)
  expect(airAt(-32, 1.6, 286).walls, "in the gate").toBeGreaterThan(airAt(-32, 1.6, 440).walls)
})

it("sets the feet down at the pace of the body, and hears it land", () => {
  const gait = new Gait()
  const count = (speed: number) => {
    let steps = 0
    for (let i = 0, x = 0; i < 600; i++) {
      x += speed / 60
      if (gait.step(1 / 60, x, 0, 0, true)?.what === "step") steps++
    }

    return steps / 10
  }
  gait.step(1 / 60, 0, 0, 0, true)
  expect(count(6.4)).toBeCloseTo(2.6, 0)
  expect(gait.step(1 / 60, 900, 0, 0, true), "carried elsewhere").toBeNull()
  expect(gait.step(1 / 60, 900, 1.5, 0, false)).toBeNull()
  expect(gait.step(1 / 60, 900, 0, 0, true)).toEqual({ what: "land", fall: 1.5 })
})
