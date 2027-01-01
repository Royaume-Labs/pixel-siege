import { describe, expect, it } from "vitest"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { DirectionField, REACH } from "@/game/world/royaume/direction-field"
import { PLACED } from "@/game/world/royaume/models"
import { World } from "@/game/world/world"
import type { ColliderBox } from "@/game/world/royaume/colliders"

/** The player on the clearing of the arrival, and a body north of a wall across it. */
const PLAYER = { x: -32, z: 440 }
const BODY = { x: -32, z: 428 }
/** A wall across the clearing, from `minx` to `maxx`, four metres north of the body. */
const wall = (minx: number, maxx: number): ColliderBox => ({ minx, maxx, miny: -1, maxy: 3, minz: 433, maxz: 434 })
/** The wall with a door 1.2 m wide in its middle, and no way around; the door is hinged 0.6 m west of the body's line. */
const DOOR = [
  wall(-124, -32.6),
  wall(-31.4, 60),
]
const DOORS = [{ x: -32.6, y: 0, z: 433.5, turn: 0, w: 1.2 }]
const way = { x: 0, z: 0 }

const fieldOf = (
  colliders: readonly ColliderBox[],
  gates: readonly { box: { alive: boolean } & ColliderBox }[] = [],
  doors: readonly {
    x: number
    y: number
    z: number
    turn: number
    w: number
  }[] = [],
) => new DirectionField({ colliders, gates, doors })

/** Whether a point stands in a wall. */
const through = ([x, z]: readonly [number, number], { minx, maxx, minz, maxz }: ColliderBox) => x > minx && x < maxx && z > minz && z < maxz

/** Follows the field in half-metre steps; says whether the body reaches the player and where it went. */
const follow = (
  field: DirectionField,
  from: {
    x: number
    z: number
  } = BODY,
) => {
  let { x, z } = from
  const path: [number, number][] = [[x, z]]

  for (let step = 0; step < 600 && Math.hypot(x - PLAYER.x, z - PLAYER.z) > 2.5; step++) {
    if (!field.directionAt(x, z, PLAYER, way)) break
    x += way.x * 0.5
    z += way.z * 0.5
    path.push([x, z])
  }

  return {
    arrived: Math.hypot(x - PLAYER.x, z - PLAYER.z) <= 2.5,
    path,
  }
}

describe("the direction field", () => {
  it("sends a body around a wall between it and the player, never through it", () => {
    const barrier = wall(-124, -20)
    const field = fieldOf([barrier])

    expect(field.reaches(BODY.x, BODY.z, PLAYER)).toBe(true)
    expect(field.directionAt(BODY.x, BODY.z, PLAYER, way)).toBe(true)
    // Aside, not into the wall.
    expect(Math.abs(way.x)).toBeGreaterThan(0.5)
    expect(Math.hypot(way.x, way.z)).toBeCloseTo(1)

    const { arrived, path } = follow(field)

    expect(arrived).toBe(true)
    for (const point of path) expect(through(point, barrier), point.join(",")).toBe(false)
  })

  it("sends a body through a door in the wall, by the door", () => {
    const field = fieldOf(DOOR, [], DOORS)

    expect(field.directionAt(BODY.x, BODY.z, PLAYER, way)).toBe(true)
    expect(way.z).toBeGreaterThan(0.8)
    expect(Math.abs(way.x)).toBeLessThan(0.6)

    const { arrived, path } = follow(field)

    expect(arrived).toBe(true)
    // It crosses the wall within the door, and nowhere else.
    for (const point of path)
      expect(
        DOOR.some((piece) => through(point, piece)),
        point.join(","),
      ).toBe(false)
  })

  it("knows no way through the wall when the opening is narrower than a body's passage and no door marks it", () => {
    // The lattice of a metre finds an opening by a door or by a cell a body stands in: 1.2 m exactly between two cells is neither.
    expect(fieldOf(DOOR).reaches(BODY.x, BODY.z, PLAYER)).toBe(false)
  })

  it("knows no way through a door the furniture stands against", () => {
    // A bench flush against the wall, behind the door: the doorway stands open, and a body cannot stand in it.
    const bench: ColliderBox = { minx: -32.4, maxx: -31.6, miny: 0.08, maxy: 0.86, minz: 430.5, maxz: 433 }
    const field = fieldOf([...DOOR, bench], [], DOORS)

    expect(field.reaches(BODY.x, BODY.z, PLAYER)).toBe(false)
    expect(field.directionAt(BODY.x, BODY.z, PLAYER, way)).toBe(false)
  })

  it("closes the way when a gate shuts over the door, and opens it again", () => {
    const gate = {
      box: { minx: -32.6, maxx: -31.4, miny: 0, maxy: 3, minz: 433, maxz: 434, alive: true },
    }
    const field = fieldOf(DOOR, [gate], DOORS)

    expect(field.reaches(BODY.x, BODY.z, PLAYER)).toBe(false)
    expect(field.directionAt(BODY.x, BODY.z, PLAYER, way)).toBe(false)

    gate.box.alive = false

    expect(field.reaches(BODY.x, BODY.z, PLAYER)).toBe(true)
    expect(follow(field).arrived).toBe(true)
  })

  it("searches again only when the player changes cell", () => {
    const field = fieldOf([])
    const target = { x: PLAYER.x, z: PLAYER.z }

    field.directionAt(BODY.x, BODY.z, target, way)
    expect(field.searches).toBe(1)

    for (let i = 0; i < 50; i++) field.directionAt(-60 + i * 0.37, 428 + (i % 7), target, way)
    expect(field.searches).toBe(1)

    // A metre makes a cell: the player wanders inside theirs, then steps into the next.
    target.x += 0.9
    field.directionAt(BODY.x, BODY.z, target, way)
    expect(field.searches).toBe(1)
    target.x += 0.2
    field.directionAt(BODY.x, BODY.z, target, way)
    expect(field.searches).toBe(2)
  })

  it("spreads its searches over the frames: two a frame, the rest when the next opens", () => {
    const field = fieldOf([])
    const players = [0, 4, 8].map((dx) => ({ x: PLAYER.x + dx, z: PLAYER.z }))

    field.frame()
    for (const player of players) field.directionAt(BODY.x, BODY.z, player, way)
    expect(field.searches).toBe(3)

    // They all step into the next cell in one frame: the frame has searched enough already.
    for (const player of players) {
      player.x += 1.1
      field.directionAt(BODY.x, BODY.z, player, way)
    }
    expect(field.searches).toBe(3)

    field.frame()
    for (const player of players) field.directionAt(BODY.x, BODY.z, player, way)
    expect(field.searches).toBe(5)

    field.frame()
    for (const player of players) field.directionAt(BODY.x, BODY.z, player, way)
    expect(field.searches).toBe(6)
  })

  it("fills the vector it is given, and tells of no way where it has none", () => {
    const field = fieldOf([])
    const target = { x: PLAYER.x, z: PLAYER.z }

    expect(field.directionAt(BODY.x, BODY.z, target, way)).toBe(true)
    expect(Math.hypot(way.x, way.z)).toBeCloseTo(1)

    // Where the player stands, and beyond the reach of the field.
    expect(field.directionAt(PLAYER.x, PLAYER.z, target, way)).toBe(false)
    expect(field.reaches(PLAYER.x, PLAYER.z, target)).toBe(true)
    expect(field.reaches(PLAYER.x, PLAYER.z + REACH * 2, target)).toBe(false)
  })

  it("finds the way from outside a manor of the map to a player inside it", () => {
    const map = mapForMode(DEFAULT_MODE)
    const world = new World({ generator: map }).regenerate("A")
    const manor = PLACED.find(({ model }) => model === "manor")!
    const target = { x: manor.x, z: manor.z }
    let { x, z } = { x: manor.x + 30, z: manor.z }
    let arrived = false

    for (let step = 0; step < 600 && !arrived; step++) {
      if (!world.directionAt(x, z, target, way)) break
      x += way.x * 0.5
      z += way.z * 0.5
      arrived = Math.hypot(x - target.x, z - target.z) < 2.5
    }

    expect(arrived).toBe(true)
  })
})
