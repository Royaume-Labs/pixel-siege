import { describe, expect, it } from 'vitest'
import { PlayerMovement } from './player-movement.ts'
import { PLAYER_MOVEMENT } from '../../entities/player/player-state.ts'

describe('PlayerMovement', () => {
  it('starts grounded with the legacy movement configuration', () => {
    const movement = new PlayerMovement()

    expect(Object.isFrozen(movement.config)).toBe(true)
    expect(movement.config.baseSpeed).toBe(PLAYER_MOVEMENT.baseSpeed)
    expect(movement.config.gravity).toBe(25)
    expect(movement.config.jumpImpulse).toBe(8.6)
    expect(movement.config.dashDuration).toBe(0.2)
    expect(movement.config.dashCooldown).toBe(2.8)

    expect(movement.onGround).toBe(true)
    expect(movement.jumps).toBe(0)
    expect(movement.superUsed).toBe(false)
    expect(movement.slamming).toBe(false)
    expect(movement.airTime).toBe(0)
    expect(movement.dashT).toBe(0)
    expect(movement.dashCd).toBe(0)
    expect(movement.dashDir).toEqual({ x: 0, z: 0 })
    expect(movement.dashCooldown).toBe(2.8)
    expect(movement.forwardBoost).toBe(0)
    expect(movement.forwardBoostDir).toEqual({ x: 0, z: -1 })
    expect(movement.speedMultiplier).toBe(1)
    expect(movement.moving).toBe(false)
    expect(movement.walkPhase).toBe(0)
    expect(movement.bobT).toBe(0)
    expect(movement.isDashing).toBe(false)
    expect(movement.canDash).toBe(true)
  })

  it('accepts per-run configuration overrides without mutating the defaults', () => {
    const movement = new PlayerMovement({
      dashCooldown: 1.4,
      baseSpeed: 9,
    })

    expect(movement.dashCooldown).toBe(1.4)
    expect(movement.config.baseSpeed).toBe(9)
    expect(PLAYER_MOVEMENT.dashCooldown).toBe(2.8)
    expect(PLAYER_MOVEMENT.baseSpeed).toBeCloseTo(7.168)
  })

  it('ticks the dash timers down to zero', () => {
    const movement = new PlayerMovement()
    movement.startDash(1, 0)

    movement.tick(0.05)
    expect(movement.dashT).toBeCloseTo(0.15)
    expect(movement.dashCd).toBeCloseTo(2.75)
    expect(movement.isDashing).toBe(true)

    movement.tick(5)
    expect(movement.dashT).toBe(0)
    expect(movement.dashCd).toBe(0)
    expect(movement.isDashing).toBe(false)
    expect(movement.canDash).toBe(true)
  })

  it('starts a dash with its direction, duration and cooldown', () => {
    const movement = new PlayerMovement()
    movement.startDash(0.6, -0.8)

    expect(movement.dashDir).toEqual({ x: 0.6, z: -0.8 })
    expect(movement.dashT).toBe(0.2)
    expect(movement.dashCd).toBe(2.8)
    expect(movement.isDashing).toBe(true)
    expect(movement.canDash).toBe(false)
  })

  it('tracks the jump, super-jump and landing transitions', () => {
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

  it('resets every per-run field', () => {
    const movement = new PlayerMovement()
    movement.beginSuperJump(0.5, 0.5)
    movement.startDash(1, 0)
    movement.speedMultiplier = 1.5
    movement.moving = true
    movement.walkPhase = 2
    movement.bobT = 3
    movement.airTime = 0.8

    movement.reset()

    expect(movement.onGround).toBe(true)
    expect(movement.jumps).toBe(0)
    expect(movement.superUsed).toBe(false)
    expect(movement.slamming).toBe(false)
    expect(movement.airTime).toBe(0)
    expect(movement.dashT).toBe(0)
    expect(movement.dashCd).toBe(0)
    expect(movement.dashDir).toEqual({ x: 0, z: 0 })
    expect(movement.dashCooldown).toBe(2.8)
    expect(movement.forwardBoost).toBe(0)
    expect(movement.forwardBoostDir).toEqual({ x: 0, z: -1 })
    expect(movement.speedMultiplier).toBe(1)
    expect(movement.moving).toBe(false)
    expect(movement.walkPhase).toBe(0)
    expect(movement.bobT).toBe(0)
  })
})
