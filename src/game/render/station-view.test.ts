import * as THREE from "three"
import { describe, expect, it } from "vitest"

import { QUALITY } from "@/game/render/quality"
import { StationView } from "@/game/render/station-view"
import type { Station } from "@/game/systems/progression/station-system"

const STATIONS: Station[] = [
  { kind: "supply", x: 10, y: 1, z: -4, yaw: 0.5 },
  { kind: "workbench", x: -8, y: 0, z: 3, yaw: -2 },
  { kind: "armory", x: 0, y: 2, z: 12, yaw: 3 },
  { kind: "beacon", x: 3, y: 0, z: -5, yaw: 0 },
]
const COLOURS = [0x7dff5a, 0x4aa8ff, 0xff4a3a, 0xbfefff]

const lamps = (view: StationView) => view.group.children.filter((child) => child instanceof THREE.PointLight)

const strengths = (view: StationView) => lamps(view).map((lamp) => lamp.intensity)

describe("StationView", () => {
  it("hangs a lamp in its colour over each station, ahead of its front", () => {
    const view = new StationView(QUALITY.high)
    view.update(0, STATIONS)

    const lit = lamps(view)
    expect(strengths(view)).toEqual([12, 12, 12, 12])
    expect(lit.map((lamp) => lamp.color.getHex())).toEqual(COLOURS)

    for (const [index, station] of STATIONS.entries()) {
      const { x, y, z, yaw } = station
      const lamp = lit[index]!.position
      // Two metres up, a metre and a half along the way the station looks.
      expect(lamp.y).toBeCloseTo(y + 2)
      expect(Math.hypot(lamp.x - x, lamp.z - z)).toBeCloseTo(1.6)
      expect(Math.atan2(lamp.x - x, lamp.z - z)).toBeCloseTo(yaw)
    }

    view.dispose()
  })

  it("keeps every lamp in the scene, dark, between the breaks", () => {
    const view = new StationView(QUALITY.high)
    expect(strengths(view)).toEqual([0, 0, 0, 0])

    view.update(0, STATIONS)
    view.update(0, [])
    expect(lamps(view)).toHaveLength(4)
    expect(strengths(view)).toEqual([0, 0, 0, 0])
    view.dispose()
  })

  it("stands no lamp at all without the point lights of the quality, and follows a change", () => {
    const view = new StationView(QUALITY.medium)
    view.update(0, STATIONS)
    expect(lamps(view)).toHaveLength(0)

    // Told of the quality in play again: nothing moves.
    view.setQuality(QUALITY.low)
    expect(lamps(view)).toHaveLength(0)

    view.setQuality(QUALITY.high)
    expect(strengths(view)).toEqual([12, 12, 12, 12])

    view.setQuality(QUALITY.medium)
    expect(lamps(view)).toHaveLength(0)
    view.dispose()
  })
})
