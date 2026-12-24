import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from '../../entities/player/player.ts'
import {
  PLAYER_EVENTS,
  PLAYER_LANDING_ANIMATION_TIME,
  PLAYER_MOVEMENT,
} from '../../entities/player/player-state.ts'
import {
  WORLD_HALF_EXTENT,
  STRUCTURE_CATEGORIES,
} from '../../world/world-constants.ts'
import { PlayerPhysicsSystem } from './player-physics-system.ts'
import { createBox, createBoxWorld } from './player-test-world.ts'
import type { PlayerOptions } from '../../entities/player/player.ts'
import type { Collider } from '../../world/collision/collider.ts'

interface SetupOptions {
  box?: Collider | null
  category?: 'building' | 'prop'
  player?: Partial<PlayerOptions>
}

function setup({ box = null, category, player = {} }: SetupOptions = {}) {
  const events = new EventBus()
  const world = createBoxWorld({ box, category })
  const instance = new Player({ id: 1, events, ...player })
  const physics = new PlayerPhysicsSystem({ world, events })
  return { events, world, player: instance, physics }
}

function createFlatWorld() {
  return createBoxWorld()
}

describe('PlayerPhysicsSystem', () => {
  it('validates its world and event bus', () => {
    const events = new EventBus()
    expect(() => new PlayerPhysicsSystem()).toThrow(TypeError)
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new PlayerPhysicsSystem({ events })).toThrow(/collideCircle/)
    expect(
      // @ts-expect-error invalid dependencies on purpose
      () => new PlayerPhysicsSystem({ world: { collideCircle() {} } }),
    ).toThrow(/event bus/)
  })

  it('exposes the legacy playable bounds and reusable collision result', () => {
    const { physics } = setup()

    expect(physics.bounds).toBe(
      WORLD_HALF_EXTENT - PLAYER_MOVEMENT.worldBoundMargin,
    )
    expect(physics.bounds).toBe(78)
    expect(physics.collision).toEqual({ hit: false, support: null })
  })

  it('applies gravity to an airborne player and tracks air time', () => {
    const { player, physics } = setup()
    player.position.y = 5
    player.grounded = false

    physics.updateVertical(player, 0.1, null)

    expect(player.vy).toBeCloseTo(-PLAYER_MOVEMENT.gravity * 0.1)
    expect(player.feetY).toBeCloseTo(5 - PLAYER_MOVEMENT.gravity * 0.1 * 0.1)
    expect(player.movement.airTime).toBeCloseTo(0.1)
    expect(player.grounded).toBe(false)
  })

  it('keeps a grounded player resting on the ground plane without gravity', () => {
    const { player, physics } = setup()

    const landing = physics.updateVertical(player, 0.1, null)

    expect(landing).toBeNull()
    expect(player.vy).toBe(0)
    expect(player.feetY).toBe(0)
    expect(player.grounded).toBe(true)
    expect(player.movement.airTime).toBe(0)
  })

  it('jumps with the legacy impulse and emits player-jumped', () => {
    const { events, player, physics } = setup()
    const jumped = vi.fn()
    events.on(PLAYER_EVENTS.JUMPED, jumped)

    const kind = physics.jump(player)

    expect(kind).toBe('jump')
    expect(player.vy).toBe(PLAYER_MOVEMENT.jumpImpulse)
    expect(player.vy).toBe(8.6)
    expect(player.grounded).toBe(false)
    expect(player.movement.jumps).toBe(1)
    expect(player.movement.superUsed).toBe(false)
    expect(jumped).toHaveBeenCalledTimes(1)
    expect(jumped.mock.calls[0][0].player).toBe(player)
  })

  it('falls back to the ground, lands once and reports the landing', () => {
    const { events, player, physics } = setup()
    const landed = vi.fn()
    events.on(PLAYER_EVENTS.LANDED, landed)

    physics.jump(player)
    let maxHeight = player.feetY
    let steps = 0
    let lastLanding = null
    while (!player.grounded && steps < 400) {
      const support = steps === 0 ? physics.resolveHorizontal(player) : null
      lastLanding = physics.updateVertical(player, 0.016, support)
      maxHeight = Math.max(maxHeight, player.feetY)
      steps += 1
    }

    expect(steps).toBeLessThan(400)
    expect(maxHeight).toBeGreaterThan(1)
    expect(player.grounded).toBe(true)
    expect(player.feetY).toBe(0)
    expect(player.vy).toBe(0)
    expect(player.movement.jumps).toBe(0)
    expect(player.movement.superUsed).toBe(false)
    expect(lastLanding).toEqual({ landed: true, hard: false, slamming: false })
    expect(landed).toHaveBeenCalledTimes(1)
    const payload = landed.mock.calls[0][0]
    expect(payload.player).toBe(player)
    expect(payload.hard).toBe(false)
    expect(payload.slamming).toBe(false)
    expect(payload.velocity).toBeLessThan(0)
    expect(player.landingTimer).toBe(PLAYER_LANDING_ANIMATION_TIME)
  })

  it('flags a hard landing when hitting the ground faster than -9', () => {
    const { events, player, physics } = setup()
    const landed = vi.fn()
    events.on(PLAYER_EVENTS.LANDED, landed)
    player.position.y = 0.1
    player.grounded = false
    player.vy = -15

    const landing = physics.updateVertical(player, 0.016, null)

    expect(landing!.hard).toBe(true)
    expect(landed).toHaveBeenCalledTimes(1)
    expect(landed.mock.calls[0][0].hard).toBe(true)
    expect(player.grounded).toBe(true)
  })

  it('performs the super-jump once, arms the slam and applies the forward boost', () => {
    const { events, player, physics } = setup()
    const superJumped = vi.fn()
    events.on(PLAYER_EVENTS.SUPER_JUMPED, superJumped)
    player.yaw = 0

    physics.jump(player)
    player.position.y = 2
    player.vy = 3

    const kind = physics.jump(player)

    expect(kind).toBe('super-jump')
    expect(player.vy).toBe(PLAYER_MOVEMENT.superJumpImpulse)
    expect(player.vy).toBe(9.8)
    expect(player.movement.jumps).toBe(2)
    expect(player.movement.superUsed).toBe(true)
    expect(player.slamming).toBe(true)
    expect(player.movement.forwardBoost).toBe(
      PLAYER_MOVEMENT.superJumpForwardSpeed,
    )
    expect(player.movement.forwardBoostDir.x).toBeCloseTo(0)
    expect(player.movement.forwardBoostDir.z).toBeCloseTo(-1)
    expect(superJumped).toHaveBeenCalledTimes(1)

    const vy = player.vy
    expect(physics.jump(player)).toBeNull()
    expect(player.vy).toBe(vy)
    expect(superJumped).toHaveBeenCalledTimes(1)
  })

  it('ignores jump input for a dead player', () => {
    const { events, player, physics } = setup()
    const jumped = vi.fn()
    events.on(PLAYER_EVENTS.JUMPED, jumped)
    player.die()

    expect(physics.jump(player)).toBeNull()
    expect(jumped).not.toHaveBeenCalled()
    expect(player.vy).toBe(0)
  })

  it('clears the slam on landing and emits the slam impact facts', () => {
    const { events, player, physics } = setup()
    const landed = vi.fn()
    const slamImpact = vi.fn()
    events.on(PLAYER_EVENTS.LANDED, landed)
    events.on(PLAYER_EVENTS.SLAM_IMPACT, slamImpact)

    physics.jump(player)
    player.position.y = 2
    physics.jump(player)
    expect(player.slamming).toBe(true)
    expect(player.movement.superUsed).toBe(true)

    let landing = null
    let steps = 0
    while (!player.grounded && steps < 400) {
      landing = physics.updateVertical(player, 0.016, null)
      steps += 1
    }

    expect(steps).toBeLessThan(400)
    expect(landing).toEqual({ landed: true, hard: true, slamming: true })
    expect(player.slamming).toBe(false)
    expect(player.grounded).toBe(true)
    expect(player.feetY).toBe(0)
    expect(slamImpact).toHaveBeenCalledTimes(1)
    expect(slamImpact.mock.calls[0][0]).toEqual({
      player,
      x: player.position.x,
      y: 0,
      z: player.position.z,
    })
    expect(landed.mock.calls[0][0].slamming).toBe(true)
  })

  it('lands on a raised support detected through the world collision query', () => {
    const platform = createBox({
      minx: -2,
      maxx: 2,
      miny: 0,
      maxy: 2,
      minz: -2,
      maxz: 2,
    })
    const { events, player, physics } = setup({
      box: platform,
      category: STRUCTURE_CATEGORIES.PROP,
    })
    const landed = vi.fn()
    events.on(PLAYER_EVENTS.LANDED, landed)
    player.position.y = 2.3
    player.vy = 0
    player.grounded = false

    let steps = 0
    while (!player.grounded && steps < 100) {
      const support = physics.resolveHorizontal(player)
      expect(support).toBe(2)
      physics.updateVertical(player, 0.016, support)
      steps += 1
    }

    expect(steps).toBeLessThan(100)
    expect(player.grounded).toBe(true)
    expect(player.feetY).toBe(2)
    expect(player.vy).toBe(0)
    expect(landed).toHaveBeenCalledTimes(1)
  })

  it('reports the support height without moving the player', () => {
    const platform = createBox({
      minx: -2,
      maxx: 2,
      miny: 0,
      maxy: 2,
      minz: -2,
      maxz: 2,
    })
    const { player, physics } = setup({ box: platform })
    player.position.y = 2

    expect(physics.supportAt(player)).toBe(2)
    expect(player.position).toEqual({ x: 0, y: 2, z: 0 })

    player.position.x = 10
    expect(physics.supportAt(player)).toBe(0)
  })

  it('walks off a raised support and falls under gravity', () => {
    const platform = createBox({
      minx: -2,
      maxx: 2,
      miny: 0,
      maxy: 2,
      minz: -2,
      maxz: 2,
    })
    const { player, physics } = setup({ box: platform })
    player.position.y = 2
    physics.resolveHorizontal(player)
    physics.updateVertical(player, 0.016, 2)
    expect(player.grounded).toBe(true)
    expect(player.feetY).toBe(2)

    player.position.x = 10
    const support = physics.resolveHorizontal(player)
    expect(support).toBeNull()

    physics.updateVertical(player, 0.016, support)
    expect(player.grounded).toBe(false)

    const y = player.feetY
    physics.updateVertical(player, 0.016, null)
    expect(player.feetY).toBeLessThan(y)
    expect(player.vy).toBeLessThan(0)
  })

  it('keeps a grounded player within the legacy support tolerance and drops it beyond', () => {
    const platform = createBox({
      minx: -2,
      maxx: 2,
      miny: 0,
      maxy: 2,
      minz: -2,
      maxz: 2,
    })
    const { player, physics } = setup({ box: platform })
    player.position.y = 2.04
    player.vy = 0

    physics.updateVertical(player, 0.016, 2)

    expect(player.grounded).toBe(true)
    expect(player.feetY).toBeCloseTo(2.04)

    player.position.y = 2.1
    physics.updateVertical(player, 0.016, 2)
    expect(player.grounded).toBe(false)

    physics.updateVertical(player, 0.016, 2)
    expect(player.feetY).toBeLessThan(2.1)
  })

  it('pushes the player out of a wall collider horizontally', () => {
    const wall = createBox({
      minx: 1,
      maxx: 3,
      miny: 0,
      maxy: 3,
      minz: -3,
      maxz: 3,
    })
    const { player, physics } = setup({ box: wall })
    player.position.x = 0.8

    const support = physics.resolveHorizontal(player)

    expect(support).toBeNull()
    expect(player.position.x).toBeCloseTo(wall.minx - player.radius, 6)
    expect(player.position.z).toBe(0)
    expect(physics.collision.hit).toBe(true)
  })

  it('resolves collisions against a prop collider', () => {
    const barrel = createBox({
      minx: -0.5,
      maxx: 0.5,
      miny: 0,
      maxy: 1.2,
      minz: -0.5,
      maxz: 0.5,
      kind: 'barrel',
    })
    const { player, physics } = setup({
      box: barrel,
      category: STRUCTURE_CATEGORIES.PROP,
    })
    player.position.x = 0.3
    player.position.z = 0.7

    physics.resolveHorizontal(player)

    expect(player.position.x).toBeCloseTo(0.3, 6)
    expect(player.position.z).toBeCloseTo(barrel.maxz + player.radius, 6)
  })

  it('clamps the player to the world bounds ±(HALF - 2)', () => {
    const { player, physics } = setup()
    const limit = WORLD_HALF_EXTENT - PLAYER_MOVEMENT.worldBoundMargin

    player.position.x = limit + 5
    player.position.z = -limit - 5
    physics.resolveHorizontal(player)

    expect(player.position.x).toBe(limit)
    expect(player.position.z).toBe(-limit)
  })

  it('disposes its references idempotently', () => {
    const { player, physics } = setup()
    physics.dispose()
    physics.dispose()

    expect(physics.disposed).toBe(true)
    expect(physics.world).toBeNull()
    expect(() => physics.resolveHorizontal(player)).toThrow(TypeError)
  })
})

describe('PlayerPhysicsSystem with an inert world', () => {
  it('treats an empty world as flat ground', () => {
    const events = new EventBus()
    const player = new Player({ id: 1, events })
    const physics = new PlayerPhysicsSystem({
      world: createFlatWorld(),
      events,
    })

    expect(physics.resolveHorizontal(player)).toBeNull()
    expect(physics.supportAt(player)).toBe(0)
  })
})
