import { describe, expect, it } from "vitest"
import { PlayerMovement } from "@/game/components/player/player-movement"
import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"

describe("PlayerMovement", () => {
  it("accepts per-run configuration overrides without mutating the defaults", () => {
    const movement = new PlayerMovement({ dashCooldown: 1.4, baseSpeed: 9 })

    expect(movement.config.dashCooldown).toBe(1.4)
    expect(movement.config.baseSpeed).toBe(9)
    expect(PLAYER_MOVEMENT.dashCooldown).toBe(2.8)
    expect(PLAYER_MOVEMENT.baseSpeed).toBeCloseTo(7.168)
  })

  it("tracks the jump, super-jump and landing transitions", () => {
    const movement = new PlayerMovement()

    movement.beginJump()
    expect(movement.onGround).toBe(false)
    expect(movement.jumps).toBe(1)
    expect(movement.superUsed).toBe(false)
    expect(movement.slamming).toBe(false)

    movement.beginSuperJump(0, -1)
    expect(movement.jumps).toBe(2)
    expect(movement.superUsed).toBe(true)
    expect(movement.slamming).toBe(true)
    expect(movement.forwardBoost).toBe(7.2)
    expect(movement.forwardBoostDir).toEqual({ x: 0, z: -1 })
    expect(movement.onGround).toBe(false)

    movement.airTime = 0.4
    movement.markGrounded()
    expect(movement.onGround).toBe(true)
    expect(movement.jumps).toBe(0)
    expect(movement.superUsed).toBe(false)
    expect(movement.airTime).toBe(0)
  })
})
