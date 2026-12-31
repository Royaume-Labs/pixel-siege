import { describe, expect, it } from "vitest"

import { STATIONS } from "@/game/data/stations"
import { StationSystem, type StationWorld } from "@/game/systems/progression/station-system"

const world = (free: (x: number, z: number) => boolean): StationWorld => ({
  heightAt: () => 0,
  spawnManager: { isFreeSpot: free },
})

/** Whether `point` lies inside the triangle `a b c`. */
const inside = (
  point: {
    x: number
    z: number
  },
  ...[a, b, c]: {
    x: number
    z: number
  }[]
) => {
  const cross = (
    p: {
      x: number
      z: number
    },
    q: {
      x: number
      z: number
    },
    r: {
      x: number
      z: number
    },
  ) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x)
  const turns = [
    cross(a, b, point),
    cross(b, c, point),
    cross(c, a, point),
  ]
  return turns.every((turn) => turn >= 0) || turns.every((turn) => turn <= 0)
}

describe("the stations", () => {
  it("stands the three stalls in a triangle ahead of the player, the beacon within, then takes them away", () => {
    const system = new StationSystem()
    system.deploy(
      world(() => true),
      { x: 0, z: 0 },
      0,
    )

    expect(system.stations.map(({ kind }) => kind)).toEqual(["supply", "workbench", "armory", "beacon"])
    const by = (kind: string) => system.stations.find((station) => station.kind === kind)!
    expect(by("supply").z).toBeCloseTo(-STATIONS.supply.reach)
    expect(by("supply").x).toBeCloseTo(0)
    expect(by("beacon").z).toBeCloseTo(-STATIONS.beacon.reach)

    const stalls = ["supply", "workbench", "armory"].map(by)
    expect(stalls.every(({ z }) => z < 0)).toBe(true)
    expect(stalls[1]!.x).toBeLessThan(0)
    expect(stalls[2]!.x).toBeGreaterThan(0)
    // Each stands where the player looks to see it: the yaw of a station is that direction.
    for (const station of system.stations) expect(Math.atan2(station.x, station.z)).toBeCloseTo(station.yaw)

    expect(inside(by("beacon"), ...stalls)).toBe(true)
    expect(system.near({ x: 0, z: -STATIONS.supply.reach + 1.5 }, 0)?.kind).toBe("supply")
    expect(system.near({ x: 0, z: -STATIONS.beacon.reach - 1 }, Math.PI)?.kind).toBe("beacon")

    system.clear()
    expect(system.near({ x: 0, z: -8 }, 0)).toBeNull()
  })

  it("keeps out of what is taken", () => {
    const system = new StationSystem()
    system.deploy(
      world((_, z) => z > 0),
      { x: 0, z: 0 },
      0,
    )

    expect(system.stations.length).toBe(4)

    for (const { z } of system.stations) expect(z).toBeGreaterThan(0)
  })

  it("leaves a stall out when nothing is free for it, and stands the others anyway", () => {
    const system = new StationSystem()
    // A corridor behind the player: a stall fits at the far end, the beacon nearer.
    system.deploy(
      world((x, z) => z > 0 && Math.abs(x) < 0.1),
      { x: 0, z: 0 },
      0,
    )

    expect(system.stations.map(({ kind }) => kind)).toEqual(["supply", "beacon"])
    expect(system.stations.every(({ z }) => z > 0)).toBe(true)
  })
})
