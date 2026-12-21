import { describe, expect, it } from 'vitest'
import { PLAYER_CONSTANTS } from '../core/constants.js'
import { EventBus } from '../core/event-bus.js'
import { Player } from '../entities/player.js'
import { PlayerMovementSystem } from './player-movement-system.js'

function createSystem(options = {}) {
  const player = new Player({ id: 1, events: new EventBus() })
  const system = new PlayerMovementSystem({ player, ...options })
  return { player, system }
}

describe('PlayerMovementSystem', () => {
  it('requires a player and a support query', () => {
    expect(() => new PlayerMovementSystem()).toThrow(TypeError)
    expect(
      () =>
        new PlayerMovementSystem({
          player: new Player({ id: 1, events: new EventBus() }),
          querySupport: 'ground',
        }),
    ).toThrow(TypeError)
  })

  it('moves forward along the yaw direction at the legacy speed', () => {
    const { player, system } = createSystem()
    player.moveIntent.z = 1

    system.update(0.1)

    expect(player.position.x).toBeCloseTo(0)
    expect(player.position.z).toBeCloseTo(-PLAYER_CONSTANTS.BASE_SPEED * 0.1)
    expect(player.velocity.x).toBeCloseTo(0)
    expect(player.velocity.z).toBeCloseTo(-PLAYER_CONSTANTS.BASE_SPEED)
    expect(player.moving).toBe(true)
    expect(player.walkPhase).toBeCloseTo(
      0.1 * PLAYER_CONSTANTS.BASE_SPEED * PLAYER_CONSTANTS.WALK_PHASE_RATE,
    )
  })

  it('rotates the movement vector with the yaw and normalizes diagonals', () => {
    const { player, system } = createSystem()
    player.yaw = Math.PI / 2
    player.moveIntent.x = 1
    player.moveIntent.z = 1

    system.update(0.1)

    const distance = Math.hypot(player.position.x, player.position.z)
    expect(distance).toBeCloseTo(PLAYER_CONSTANTS.BASE_SPEED * 0.1, 6)
    expect(player.position.x).toBeCloseTo(-distance / Math.SQRT2, 6)
    expect(player.position.z).toBeCloseTo(-distance / Math.SQRT2, 6)
  })

  it('slows horizontal movement in the air and decays the walk cycle when idle', () => {
    const { player, system } = createSystem()
    player.grounded = false
    player.walkPhase = 1
    player.moveIntent.z = 1

    system.update(0.05)

    expect(player.velocity.z).toBeCloseTo(
      -PLAYER_CONSTANTS.BASE_SPEED * PLAYER_CONSTANTS.AIR_MOVE_FACTOR,
    )
    expect(player.walkPhase).toBeCloseTo(
      1 - 0.05 * PLAYER_CONSTANTS.WALK_PHASE_DECAY,
    )

    player.moveIntent.z = 0
    system.update(0.05)
    expect(player.walkPhase).toBeLessThan(0.8)
    expect(player.moving).toBe(false)
  })

  it('jumps with the legacy impulse, falls under gravity and lands on the support', () => {
    const { player, system } = createSystem()
    player.jumpIntent = true

    system.update(0.01)

    expect(player.jumpIntent).toBe(false)
    expect(player.grounded).toBe(false)
    expect(player.velocity.y).toBeCloseTo(
      PLAYER_CONSTANTS.JUMP_VELOCITY - PLAYER_CONSTANTS.GRAVITY * 0.01,
    )
    expect(player.position.y).toBeGreaterThan(0)

    let maxHeight = player.position.y
    let steps = 0
    while (!player.grounded && steps < 400) {
      system.update(0.016)
      maxHeight = Math.max(maxHeight, player.position.y)
      steps += 1
    }

    expect(steps).toBeLessThan(400)
    expect(player.grounded).toBe(true)
    expect(player.position.y).toBe(0)
    expect(player.velocity.y).toBe(0)
    expect(maxHeight).toBeGreaterThan(1)
  })

  it('stays on a raised support and ignores a jump request while airborne', () => {
    const { player, system } = createSystem({
      querySupport: () => 0.5,
    })

    system.update(0.016)
    expect(player.position.y).toBe(0.5)
    expect(player.grounded).toBe(true)

    player.jumpIntent = true
    system.update(0.016)
    expect(player.grounded).toBe(false)
    const velocityAfterLaunch = player.velocity.y
    const yAfterLaunch = player.position.y

    player.jumpIntent = true
    system.update(0.016)
    expect(player.jumpIntent).toBe(false)
    expect(player.velocity.y).toBeLessThan(velocityAfterLaunch)
    expect(player.position.y).toBeGreaterThan(yAfterLaunch)
  })

  it('does not move a dead player and rejects invalid deltas', () => {
    const { player, system } = createSystem()
    player.moveIntent.z = 1
    player.die()

    system.update(0.1)
    expect(player.position).toEqual({ x: 0, y: 0, z: 0 })
    expect(() => system.update(-1)).toThrow(RangeError)
  })
})
