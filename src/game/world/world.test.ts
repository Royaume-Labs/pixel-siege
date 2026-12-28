import { beforeAll, describe, expect, it } from "vitest"
import { Collider } from "@/game/world/collision/collider"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { World } from "@/game/world/world"
import { DEFAULT_SPAWN, WORLD_HALF_EXTENT } from "@/game/world/world-constants"

const wall = () => new Collider({ minx: 4, maxx: 5, miny: 0, maxy: 3, minz: -2, maxz: 2 })

/** A flat map with one wall in it. */
function createWorld() {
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
  it("finds nothing before it has a map", () => {
    const world = new World()
    expect(world.isGenerated).toBe(false)
    expect(world.spawn).toEqual(DEFAULT_SPAWN)
    expect(world.colliders).toEqual([])
    expect(aim(world)).toBeNull()
    expect(() => world.regenerate("A")).toThrow(/generator/)
  })

  it("adopts the map of its generator", () => {
    const { world, only } = createWorld()
    expect(world.seedStr).toBe("A")
    expect(world.spawn).toEqual({ x: 1, z: 2 })
    expect(world.colliders).toEqual([only])
    expect(world.halfExtent).toBe(WORLD_HALF_EXTENT)
    expect(world.heightAt(3, 3)).toBe(0)
    expect(world.spawnManager.isFreeSpot(4.5, 0)).toBe(false)
  })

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

describe("World on the kingdom", () => {
  let world: World
  beforeAll(() => {
    world = new World({ generator: new KingdomMap() }).regenerate("A")
  })

  it("carries bodies on the relief", () => {
    expect(world.hasRelief).toBe(true)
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
})
