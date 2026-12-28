import * as THREE from "three"
import { describe, expect, it } from "vitest"

import { flareGlow } from "@/game/render/drop-flare"
import { DropLights } from "@/game/render/drop-lights"
import { SOLDIER_SCALE } from "@/game/render/drop-rigs"
import { QUALITY } from "@/game/render/quality"
import { DropSystem } from "@/game/systems/drop/drop-system"

const CLOCK = 0

const arrival = (quality = QUALITY.high) => {
  const group = new THREE.Group()
  const system = new DropSystem({
    mode: "online",
    seed: "kingdom",
    localId: 0,
    skippable: false,
    zone: { x: 20, y: 3, z: -10 },
  })
  const lights = new DropLights(group, system, quality)
  /** Shines `seconds` after boarding, negative during the aerial shot. */
  const shine = (seconds: number, aboard = true) => {
    system.time = system.opening + seconds
    lights.shine(system.aircraft(), CLOCK, aboard)
  }
  /** The lamps, the glow last, as they stand in the scene. */
  const lamps = () => group.children.filter((child) => child instanceof THREE.PointLight)
  const strengths = () => lamps().map((lamp) => lamp.intensity)
  return { group, system, lights, shine, lamps, strengths }
}

describe("the lights of the arrival", () => {
  it("stand in the scene from the start, dark, and shine by their intensity alone", () => {
    const { system, lights, shine, lamps, strengths } = arrival()
    const [lamp, fill, glow] = lamps()

    expect(strengths()).toEqual([0, 0, 0])
    expect(glow!.position.toArray()).toEqual([20, 5.5, -10])

    shine(-1)
    expect(strengths()).toEqual([0, 0, 0])

    // Aboard: the cabin is lit red, before the flare is thrown.
    shine(1)
    const at = system.aircraft()
    expect(lamp!.intensity).toBe(6)
    expect(lamp!.color.getHex()).toBe(0xff2a1a)
    expect(fill!.intensity).toBe(2.2)
    expect(glow!.intensity).toBe(0)
    // Over the aircraft, as children of the craft would be.
    expect(lamp!.position.y).toBeCloseTo(at.y + 2.6 * SOLDIER_SCALE)
    expect(lamp!.position.z).toBeCloseTo(at.z + 5 * SOLDIER_SCALE)
    expect(lamp!.position.x).toBeCloseTo(at.x)
    expect(fill!.position.y).toBeCloseTo(at.y + 2.2 * SOLDIER_SCALE)

    shine(16)
    expect(lamp!.color.getHex()).toBe(0xff9a1a)
    expect(glow!.intensity).toBeCloseTo(flareGlow(CLOCK))
    shine(30)
    expect(lamp!.color.getHex()).toBe(0x2cff55)

    // Everyone is down: the cabin stays dark for good, the flare keeps burning.
    shine(40, false)
    expect(lamp!.intensity).toBe(0)
    expect(fill!.intensity).toBe(0)
    expect(glow!.intensity).toBeGreaterThan(0)

    // Never hidden: a light seen coming or going rebuilds every shader.
    expect(lamps().every((light) => light.visible)).toBe(true)
    lights.dispose()
    expect(lamps()).toHaveLength(0)
  })

  it("are none at all without the point lights of the quality, and follow a change", () => {
    const { group, lights, shine, lamps, strengths } = arrival(QUALITY.medium)
    expect(lamps()).toHaveLength(0)
    expect(() => shine(1)).not.toThrow()

    lights.setQuality(QUALITY.low)
    expect(lamps()).toHaveLength(0)

    lights.setQuality(QUALITY.high)
    expect(strengths()).toEqual([0, 0, 0])
    shine(1)
    expect(strengths()).toEqual([6, 2.2, 0])

    // Told of the quality in play again: nothing moves.
    lights.setQuality(QUALITY.high)
    expect(lamps()).toHaveLength(3)

    lights.setQuality(QUALITY.medium)
    expect(group.children).toHaveLength(0)
    lights.dispose()
  })
})
