import { assert, beforeAll, describe, expect, it } from "vitest"
import { Collider } from "@/game/world/collision/collider"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { royaumeFixtures } from "@/game/world/royaume/operation-royaume"
import { World } from "@/game/world/world"

const wall = () => new Collider({ minx: 4, maxx: 5, miny: 0, maxy: 3, minz: -2, maxz: 2 })

/** A flat map with one wall in it. */
const createWorld = () => {
  const only = wall()
  const world = new World({
    generator: {
      generate: (seed) => ({
        seedStr: String(seed),
        colliders: [only],
        spawn: { x: 1, z: 2 },
      }),
    },
  })
  return {
    world: world.regenerate("A"),
    only,
  }
}

const aim = (world: World) => world.rayWorld(0, 1, 0, 1, 0, 0, 50)

describe("World", () => {
  it("keeps its map when the generator fails", () => {
    let fails = false
    const world = new World({
      generator: {
        generate: () => {
          if (fails) throw new Error("broken")

          return {
            seedStr: "A",
            colliders: [wall()],
            spawn: { x: 0, z: 0 },
          }
        },
      },
    })
    world.regenerate("A")
    fails = true
    expect(() => world.regenerate("B")).toThrow("broken")
    expect(world.colliders).toHaveLength(1)
  })

  it("stops bodies and rays at the walls", () => {
    const { world, only } = createWorld()
    expect(aim(world)).toMatchObject({ t: 4, col: only })
    const body = { x: 3.8, z: 0 }
    expect(world.collideCircle(body, 0.4, 0, 1.8, true).hit).toBe(true)
    expect(body.x).toBeCloseTo(3.6)
  })

  it("counts a wall put up or taken down at once", () => {
    const { world, only } = createWorld()
    const before = world.colliders
    expect(world.removeCollider(only)).toBe(true)
    expect(world.removeCollider(only)).toBe(false)
    expect(aim(world)).toBeNull()
    expect(before).toHaveLength(1)
    expect(world.addCollider(only)).toBe(true)
    expect(world.addCollider(only)).toBe(false)
    expect(aim(world)!.t).toBe(4)
  })

  it("is empty for good once disposed", () => {
    const { world, only } = createWorld()
    world.dispose()
    world.dispose()
    expect(world.isGenerated).toBe(false)
    expect(aim(world)).toBeNull()
    expect(world.addCollider(only)).toBe(false)
    expect(() => world.regenerate("A")).toThrow(/disposed/)
  })
})

describe("World on Operation Royaume", () => {
  let world: World
  beforeAll(() => {
    world = new World({ generator: mapForMode(DEFAULT_MODE) }).regenerate("A")
  })

  it("carries bodies on the relief, and knows the map it was made from", () => {
    expect(world.hasRelief).toBe(true)
    expect(world.map?.id).toBe("operation-royaume")
    const { x, z } = world.spawn
    const ground = world.heightAt(x, z)
    expect(world.collideCircle({ x, z }, 0.4, ground, 1.8).support).toBe(ground)
  })

  it("ends the rays on the ground", () => {
    const { x, z } = world.spawn
    const ground = world.heightAt(x, z)
    const hit = world.rayWorld(x, ground + 5, z, 0, -1, 0, 50)!
    expect(hit).toMatchObject({ ground: true, col: null })
    expect(hit.t).toBeCloseTo(5, 0)
  })

  it("answers the same with a grid as by scanning every wall", () => {
    const flat = new World({
      generator: {
        generate: () => ({
          seedStr: "A",
          colliders: world.colliders,
          spawn: { x: 0, z: 0 },
        }),
      },
    }).regenerate("A")
    const { x, z } = world.spawn

    for (let turn = 0; turn < 24; turn++) {
      const angle = (turn / 24) * Math.PI * 2
      // High enough to meet walls, not the ground.
      const height = world.heightAt(x, z) + 1.6
      const [dx, dz] = [
        Math.cos(angle),
        Math.sin(angle),
      ]
      const near = world.rayWorld(x, height, z, dx, 0, dz, 120)

      if (!near || near.ground) continue

      expect(flat.rayWorld(x, height, z, dx, 0, dz, 120)!.t).toBe(near.t)
    }
  })

  it("stops bodies at the limits nobody sees, and lets shots through them", () => {
    // The edge of the playable square: a wall to bodies alone, four metres thick.
    const edge = -world.halfExtent
    const limit = world.colliders.find((c) => c.projectile === false && c.maxx === edge && c.minz === edge)
    assert(limit, "the map lays a limit along its western edge")
    const y = limit.miny + 2

    expect(world.rayWorld(edge - 8, y, 0, 1, 0, 0, 16)).toBeNull()
    expect(world.collideCircle({ x: edge - 2, z: 0 }, 0.4, y - 1, 2, false).hit).toBe(true)
    // The same box, told to stop shots, stops one.
    const wall = new Collider({ ...limit, projectile: true })
    const both = new World({
      generator: {
        generate: () => ({
          seedStr: "A",
          colliders: [wall],
          spawn: { x: 0, z: 0 },
        }),
      },
    }).regenerate("A")

    expect(both.rayWorld(edge - 8, y, 0, 1, 0, 0, 16)?.col).toBe(wall)
  })

  it("copies the boxes of what moves in the buildings once, and each copy lives and dies with its box", () => {
    const fixtures = royaumeFixtures
    const entrance = fixtures.boxes.find((box) => box.tag === "entrance")!
    const copy = world.colliders.find((c) => c.minx === entrance.minx && c.maxz === entrance.maxz && c.maxy === entrance.maxy)!

    expect(world.colliders).toHaveLength(mapForMode(DEFAULT_MODE).generate("A").colliders.length + fixtures.boxes.length)
    expect(copy.alive).toBe(false)

    fixtures.setEntrance(false)
    fixtures.update(10)

    expect(copy.alive).toBe(true)
    expect(fixtures.entranceOpen).toBe(false)
  })

  it("knows where the king sleeps and how high his seat stands", () => {
    expect(world.throne).toEqual({ x: 28, z: -347.5 })
    expect(world.throneRise).toBe(2)
    expect(world.heightAt(world.throne.x, world.throne.z)).toBe(46)
    expect(world.zoneAt(world.throne.x, world.throne.z).name).toBe("Château royal")
  })
})
