import { describe, expect, it } from "vitest"
import type { Player } from "@/game/entities/player/player"
import { WeaponSway } from "@/game/render/weapon-sway"

const player = (over: object = {}) =>
  ({
    yaw: 0,
    pitch: 0,
    vy: 0,
    movement: {
      velocity: { x: 0, z: 0 },
      evade: null,
      onGround: true,
    },
    ...over,
  }) as unknown as Player

describe("WeaponSway", () => {
  it("lags behind the look, then comes back", () => {
    const sway = new WeaponSway()
    const body = player()
    sway.update(1 / 60, body, false)
    body.yaw = 0.2
    sway.update(1 / 60, body, false)
    expect(sway.yaw).toBeLessThan(0)

    for (let i = 0; i < 90; i++) sway.update(1 / 60, body, false)

    expect(sway.yaw).toBeCloseTo(0, 3)
  })

  it("cants into a slide, barely so down the sights", () => {
    const body = player({
      movement: {
        velocity: { x: 0, z: -10 },
        evade: { kind: "slide" },
        onGround: true,
      },
    })
    const hip = new WeaponSway()
    const sights = new WeaponSway()

    for (let i = 0; i < 30; i++) {
      hip.update(1 / 60, body, false)
      sights.update(1 / 60, body, true)
    }

    expect(hip.roll).toBeGreaterThan(0.2)
    expect(sights.roll).toBeLessThan(0.05)
  })

  it("tucks the weapon away through a roll", () => {
    const body = player({
      movement: {
        velocity: { x: 0, z: -8 },
        evade: { kind: "roll-forward", time: 0.3, duration: 0.6 },
        onGround: true,
      },
    })
    const sway = new WeaponSway()

    for (let i = 0; i < 30; i++) sway.update(1 / 60, body, false)

    expect(sway.y).toBeLessThan(-0.1)
    expect(sway.pitch).toBeLessThan(-0.3)
  })
})
