import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { PlayerMovement } from '../../components/player/player-movement.ts'
import { Player } from '../../entities/player/player.ts'
import {
  PLAYER_EVENTS,
  PLAYER_LOOK,
  PLAYER_MOVEMENT,
  PLAYER_VIEWS,
} from '../../entities/player/player-state.ts'
import {
  WORLD_HALF_EXTENT,
  STRUCTURE_CATEGORIES,
} from '../../world/world-constants.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import { PlayerMovementSystem, type Body } from './player-movement-system.ts'
import { PlayerPhysicsSystem } from './player-physics-system.ts'
import {
  createBox,
  createBoxWorld,
  createStubInput,
} from './player-test-world.ts'
import type { PlayerOptions } from '../../entities/player/player.ts'
import type { Collider } from '../../world/collision/collider.ts'
import type { PlayerMovementConfig } from '../../components/player/player-movement.ts'

interface SetupOptions {
  bodies?: () => Body[]
  box?: Collider | null
  category?: 'building' | 'prop'
  player?: Partial<PlayerOptions>
  movement?: Partial<PlayerMovementConfig>
}

function setup({
  box = null,
  category,
  player = {},
  movement,
  bodies,
}: SetupOptions = {}) {
  const events = new EventBus()
  const world = createBoxWorld({ box, category })
  const instance = new Player({
    id: 1,
    events,
    ...player,
    // Instant speed, so that each step can be checked against its formula.
    movement: new PlayerMovement({
      acceleration: Infinity,
      deceleration: Infinity,
      ...movement,
    }),
  })
  const input = createStubInput()
  const physics = new PlayerPhysicsSystem({ world, events })
  const system = new PlayerMovementSystem({
    player: instance,
    input,
    physics,
    events,
    bodies,
  })
  return { events, world, player: instance, input, physics, system }
}

describe('PlayerMovementSystem', () => {
  it('validates its dependencies', () => {
    const events = new EventBus()
    const player = new Player({ id: 1, events })
    const input = createStubInput()
    const physics = new PlayerPhysicsSystem({
      world: createBoxWorld(),
      events,
    })

    expect(() => new PlayerMovementSystem()).toThrow(TypeError)
    // @ts-expect-error missing dependency on purpose
    expect(() => new PlayerMovementSystem({ input, physics, events })).toThrow(
      /player/,
    )
    // @ts-expect-error missing dependency on purpose
    expect(() => new PlayerMovementSystem({ player, physics, events })).toThrow(
      /input/,
    )
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new PlayerMovementSystem({ player, input, events })).toThrow(
      /physics/,
    )
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new PlayerMovementSystem({ player, input, physics })).toThrow(
      /event bus/,
    )
  })

  it('moves forward along the yaw direction at the legacy speed', () => {
    const { player, input, system } = setup()
    // Legacy default yaw is Math.PI: forward = (-sin yaw, -cos yaw) = +Z.
    input.down.add(INPUT_ACTIONS.FORWARD)

    system.update(0.1)

    expect(player.position.x).toBeCloseTo(0)
    expect(player.position.z).toBeCloseTo(PLAYER_MOVEMENT.baseSpeed * 0.1)
    expect(player.moving).toBe(true)
    expect(player.walkPhase).toBeCloseTo(
      0.1 * PLAYER_MOVEMENT.baseSpeed * PLAYER_MOVEMENT.walkPhaseRate,
    )
    expect(player.bobTime).toBeCloseTo(
      0.1 * PLAYER_MOVEMENT.baseSpeed * PLAYER_MOVEMENT.walkPhaseRate,
    )
    expect(player.grounded).toBe(true)
  })

  it('moves backward, strafes and normalizes diagonal movement', () => {
    const { player, input, system } = setup()

    input.down.add(INPUT_ACTIONS.BACKWARD)
    system.update(0.05)
    expect(player.position.z).toBeCloseTo(-PLAYER_MOVEMENT.baseSpeed * 0.05)

    player.position.x = 0
    player.position.z = 0
    input.down.clear()
    input.down.add(INPUT_ACTIONS.RIGHT)
    system.update(0.05)
    // At yaw = PI, the right vector is -X.
    expect(player.position.x).toBeCloseTo(-PLAYER_MOVEMENT.baseSpeed * 0.05)
    expect(player.position.z).toBeCloseTo(0, 6)

    player.position.x = 0
    player.position.z = 0
    input.down.clear()
    input.down.add(INPUT_ACTIONS.LEFT)
    system.update(0.05)
    expect(player.position.x).toBeCloseTo(PLAYER_MOVEMENT.baseSpeed * 0.05)

    player.position.x = 0
    player.position.z = 0
    input.down.clear()
    input.down.add(INPUT_ACTIONS.FORWARD)
    input.down.add(INPUT_ACTIONS.RIGHT)
    system.update(0.05)
    const distance = Math.hypot(player.position.x, player.position.z)
    expect(distance).toBeCloseTo(PLAYER_MOVEMENT.baseSpeed * 0.05, 6)
    expect(player.position.z).toBeCloseTo(distance / Math.SQRT2, 6)
    expect(player.position.x).toBeCloseTo(-distance / Math.SQRT2, 6)
  })

  it('rotates the movement vector with the player yaw', () => {
    const { player, input, system } = setup()
    player.yaw = Math.PI / 2
    input.down.add(INPUT_ACTIONS.FORWARD)

    system.update(0.05)

    expect(player.position.x).toBeCloseTo(-PLAYER_MOVEMENT.baseSpeed * 0.05)
    expect(player.position.z).toBeCloseTo(0, 6)

    player.position.x = 0
    player.position.z = 0
    player.yaw = 0
    system.update(0.05)
    expect(player.position.x).toBeCloseTo(0, 6)
    expect(player.position.z).toBeCloseTo(-PLAYER_MOVEMENT.baseSpeed * 0.05)
  })

  it('is frame-rate independent for equal simulated time', () => {
    const single = setup()
    const stepped = setup()
    single.input.down.add(INPUT_ACTIONS.FORWARD)
    stepped.input.down.add(INPUT_ACTIONS.FORWARD)
    stepped.input.down.add(INPUT_ACTIONS.RIGHT)

    single.input.down.add(INPUT_ACTIONS.RIGHT)
    single.system.update(0.1)
    for (let i = 0; i < 10; i++) stepped.system.update(0.01)

    expect(stepped.player.position.x).toBeCloseTo(single.player.position.x, 6)
    expect(stepped.player.position.z).toBeCloseTo(single.player.position.z, 6)
  })

  it('slows horizontal movement in the air and decays the walk cycle when idle', () => {
    const { player, input, system } = setup()
    player.position.y = 5
    player.grounded = false
    player.walkPhase = 1
    input.down.add(INPUT_ACTIONS.FORWARD)

    system.update(0.05)

    expect(player.position.z).toBeCloseTo(
      PLAYER_MOVEMENT.baseSpeed * PLAYER_MOVEMENT.airMoveFactor * 0.05,
      6,
    )
    expect(player.walkPhase).toBeCloseTo(
      1 - 0.05 * PLAYER_MOVEMENT.walkPhaseDecay,
    )
    expect(player.grounded).toBe(false)

    input.down.clear()
    system.update(0.05)
    expect(player.moving).toBe(false)
    expect(player.walkPhase).toBeLessThan(0.8)
  })

  it('applies the movement speed multiplier outside the dash', () => {
    const { player, input, system } = setup()
    player.movement.speedMultiplier = 1.5
    input.down.add(INPUT_ACTIONS.FORWARD)

    system.update(0.05)

    expect(player.position.z).toBeCloseTo(
      PLAYER_MOVEMENT.baseSpeed * 1.5 * 0.05,
      6,
    )
  })

  it('does not move a dead player and ignores look and view edges', () => {
    const { events, player, input, system } = setup()
    const toggled = vi.fn()
    events.on(PLAYER_EVENTS.VIEW_CHANGED, toggled)
    input.down.add(INPUT_ACTIONS.FORWARD)
    input.look.x = 100
    input.pressed.add(INPUT_ACTIONS.TOGGLE_VIEW)
    const yaw = player.yaw
    player.die()

    system.update(0.1)

    expect(player.position).toEqual({ x: 0, y: 0, z: 0 })
    expect(player.yaw).toBe(yaw)
    expect(toggled).not.toHaveBeenCalled()
    expect(input.look.x).toBe(100)
  })

  it('applies the accumulated mouse look with the legacy sensitivity and pitch clamp', () => {
    const { player, input, system } = setup()
    player.yaw = 1

    input.look.x = 100
    input.look.y = -50
    system.update(0.016)

    expect(player.yaw).toBeCloseTo(1 - 100 * PLAYER_LOOK.sensitivity)
    expect(player.pitch).toBeCloseTo(50 * PLAYER_LOOK.sensitivity)
    expect(input.look.x).toBe(0)
    expect(input.look.y).toBe(0)

    const yaw = player.yaw
    system.update(0.016)
    expect(player.yaw).toBe(yaw)

    input.look.y = 1e6
    system.update(0.016)
    expect(player.pitch).toBe(-PLAYER_LOOK.pitchLimit)

    input.look.y = -1e6
    system.update(0.016)
    expect(player.pitch).toBe(PLAYER_LOOK.pitchLimit)
  })

  it('toggles the view once per toggle-view press', () => {
    const { events, player, input, system } = setup()
    const changed = vi.fn()
    events.on(PLAYER_EVENTS.VIEW_CHANGED, changed)
    input.pressed.add(INPUT_ACTIONS.TOGGLE_VIEW)

    system.update(0.016)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(changed).toHaveBeenCalledTimes(1)

    input.endFrame()
    system.update(0.016)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(changed).toHaveBeenCalledTimes(1)

    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.TOGGLE_VIEW)
    system.update(0.016)
    expect(player.view).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(changed).toHaveBeenCalledTimes(2)
  })

  it('dashes in the facing direction without input and grants invulnerability', () => {
    const { events, player, input, system } = setup()
    const dashed = vi.fn()
    events.on(PLAYER_EVENTS.DASHED, dashed)
    input.pressed.add(INPUT_ACTIONS.DASH)

    system.update(0.05)

    expect(dashed).toHaveBeenCalledTimes(1)
    expect(dashed.mock.calls[0][0].player).toBe(player)
    expect(dashed.mock.calls[0][0].direction.x).toBeCloseTo(0)
    expect(dashed.mock.calls[0][0].direction.z).toBeCloseTo(1)
    expect(player.movement.dashT).toBeCloseTo(0.15)
    expect(player.movement.dashCd).toBeCloseTo(2.75)
    expect(player.invuln).toBeCloseTo(
      PLAYER_MOVEMENT.dashInvulnerability - 0.05,
    )
    expect(player.dashing).toBe(true)
    expect(player.position.x).toBeCloseTo(0, 6)
    expect(player.position.z).toBeCloseTo(PLAYER_MOVEMENT.dashSpeed * 0.05)
  })

  it('dashes along the input direction and normalizes it', () => {
    const { player, input, system } = setup()
    input.down.add(INPUT_ACTIONS.FORWARD)
    input.down.add(INPUT_ACTIONS.RIGHT)
    input.pressed.add(INPUT_ACTIONS.DASH)

    system.update(0.05)

    const { dashDir } = player.movement
    expect(Math.hypot(dashDir.x, dashDir.z)).toBeCloseTo(1)
    // At yaw = PI, forward + right = (+Z, -X) normalized.
    expect(dashDir.x).toBeCloseTo(-Math.SQRT1_2)
    expect(dashDir.z).toBeCloseTo(Math.SQRT1_2)
  })

  it('bypasses the speed multiplier while dashing, like the legacy formula', () => {
    const { player, input, system } = setup()
    player.movement.speedMultiplier = 1.5
    input.down.add(INPUT_ACTIONS.FORWARD)
    input.pressed.add(INPUT_ACTIONS.DASH)

    system.update(0.05)

    // Legacy: baseSpeed = 6.4 * (dashT > 0 ? 1 : moveMul()), plus 13 along dashDir.
    expect(player.position.z).toBeCloseTo(
      (PLAYER_MOVEMENT.baseSpeed + PLAYER_MOVEMENT.dashSpeed) * 0.05,
      6,
    )
  })

  it('prevents a new dash during the dash and its cooldown, then allows it again', () => {
    const { events, player, input, system } = setup()
    const dashed = vi.fn()
    events.on(PLAYER_EVENTS.DASHED, dashed)

    input.pressed.add(INPUT_ACTIONS.DASH)
    system.update(0.05)
    expect(dashed).toHaveBeenCalledTimes(1)

    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.DASH)
    system.update(0.05)
    expect(dashed).toHaveBeenCalledTimes(1)
    expect(player.movement.dashCd).toBeCloseTo(2.7)

    input.endFrame()
    for (let i = 0; i < 60; i++) system.update(0.05)
    expect(player.movement.dashCd).toBe(0)
    expect(player.movement.canDash).toBe(true)

    input.pressed.add(INPUT_ACTIONS.DASH)
    system.update(0.05)
    expect(dashed).toHaveBeenCalledTimes(2)
  })

  it('ignores the dash input while dead', () => {
    const { events, player, input, system } = setup()
    const dashed = vi.fn()
    events.on(PLAYER_EVENTS.DASHED, dashed)
    player.die()
    input.pressed.add(INPUT_ACTIONS.DASH)

    system.update(0.05)

    expect(player.movement.dashT).toBe(0)
    expect(dashed).not.toHaveBeenCalled()
  })

  it('jumps, super-jumps once while airborne and ignores a third press', () => {
    const { events, player, input, system } = setup()
    const jumped = vi.fn()
    const superJumped = vi.fn()
    events.on(PLAYER_EVENTS.JUMPED, jumped)
    events.on(PLAYER_EVENTS.SUPER_JUMPED, superJumped)

    input.pressed.add(INPUT_ACTIONS.JUMP)
    system.update(0.05)
    expect(jumped).toHaveBeenCalledTimes(1)
    expect(player.grounded).toBe(false)
    expect(player.movement.jumps).toBe(1)
    expect(player.movement.superUsed).toBe(false)
    expect(player.vy).toBeCloseTo(
      PLAYER_MOVEMENT.jumpImpulse - PLAYER_MOVEMENT.gravity * 0.05,
    )
    expect(player.feetY).toBeGreaterThan(0)

    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.JUMP)
    const beforeSuper = player.feetY
    system.update(0.05)
    expect(superJumped).toHaveBeenCalledTimes(1)
    expect(player.movement.jumps).toBe(2)
    expect(player.movement.superUsed).toBe(true)
    expect(player.slamming).toBe(true)
    expect(player.movement.forwardBoost).toBeCloseTo(
      PLAYER_MOVEMENT.superJumpForwardSpeed -
        0.05 * PLAYER_MOVEMENT.superJumpForwardDecay,
    )
    expect(player.vy).toBeCloseTo(
      PLAYER_MOVEMENT.superJumpImpulse - PLAYER_MOVEMENT.gravity * 0.05,
    )
    expect(player.feetY).toBeGreaterThan(beforeSuper)

    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.JUMP)
    const vyBefore = player.vy
    system.update(0.05)
    expect(superJumped).toHaveBeenCalledTimes(1)
    expect(player.vy).toBeLessThan(vyBefore)
  })

  it('applies the super-jump forward boost along the player facing direction', () => {
    const { player, input, system } = setup()
    player.yaw = 0
    input.pressed.add(INPUT_ACTIONS.JUMP)
    system.update(0.016)
    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.JUMP)
    system.update(0.016)

    expect(player.movement.forwardBoostDir.x).toBeCloseTo(0)
    expect(player.movement.forwardBoostDir.z).toBeCloseTo(-1)
    const zAfterSuper = player.position.z
    input.endFrame()
    system.update(0.016)
    expect(player.position.z).toBeLessThan(zAfterSuper)
    expect(player.movement.forwardBoost).toBeLessThan(
      PLAYER_MOVEMENT.superJumpForwardSpeed,
    )
    expect(player.movement.forwardBoost).toBeGreaterThan(0)
  })

  it('ignores the jump input while dead', () => {
    const { events, player, input, system } = setup()
    const jumped = vi.fn()
    events.on(PLAYER_EVENTS.JUMPED, jumped)
    player.die()
    input.pressed.add(INPUT_ACTIONS.JUMP)

    system.update(0.05)

    expect(jumped).not.toHaveBeenCalled()
    expect(player.vy).toBe(0)
  })

  it('lands after a jump and resets the jump chain', () => {
    const { events, player, input, system } = setup()
    const landed = vi.fn()
    events.on(PLAYER_EVENTS.LANDED, landed)
    input.pressed.add(INPUT_ACTIONS.JUMP)
    system.update(0.016)
    input.endFrame()

    let steps = 0
    while (!player.grounded && steps < 400) {
      system.update(0.016)
      steps += 1
    }

    expect(steps).toBeLessThan(400)
    expect(player.grounded).toBe(true)
    expect(player.feetY).toBe(0)
    expect(player.vy).toBe(0)
    expect(player.movement.jumps).toBe(0)
    expect(player.movement.superUsed).toBe(false)
    expect(landed).toHaveBeenCalledTimes(1)
  })

  it('decays the player timers every frame', () => {
    const { player, system } = setup()
    player.invuln = 1
    player.hurtT = 1
    player.recoil = 1
    player.landingTimer = 0.5

    system.update(0.1)

    expect(player.invuln).toBeCloseTo(0.9)
    expect(player.hurtT).toBeCloseTo(0.9)
    expect(player.recoil).toBeCloseTo(0)
    expect(player.landingTimer).toBeCloseTo(0.4)
    expect(player.bobTime).toBeCloseTo(0.1 * PLAYER_MOVEMENT.idleBobRate, 6)
  })

  it('stops against a building wall without entering the collider', () => {
    const wall = createBox({
      minx: 1,
      maxx: 3,
      miny: 0,
      maxy: 3,
      minz: -3,
      maxz: 3,
    })
    const { player, input, system } = setup({ box: wall })
    player.yaw = -Math.PI / 2
    input.down.add(INPUT_ACTIONS.FORWARD)

    for (let i = 0; i < 40; i++) system.update(0.05)

    expect(player.position.x).toBeCloseTo(wall.minx - player.radius, 6)
    expect(player.position.x).toBeLessThanOrEqual(
      wall.minx - player.radius + 1e-9,
    )
    expect(player.position.z).toBeCloseTo(0, 6)
    expect(player.position.y).toBe(0)
  })

  it('slides along a wall instead of getting stuck when moving diagonally', () => {
    const wall = createBox({
      minx: 1,
      maxx: 3,
      miny: 0,
      maxy: 3,
      minz: -3,
      maxz: 3,
    })
    const { player, input, system } = setup({ box: wall })
    player.yaw = -Math.PI / 2
    input.down.add(INPUT_ACTIONS.FORWARD)
    input.down.add(INPUT_ACTIONS.RIGHT)

    for (let i = 0; i < 10; i++) system.update(0.05)

    expect(player.position.x).toBeCloseTo(wall.minx - player.radius, 6)
    expect(player.position.z).toBeGreaterThan(1)
    expect(player.position.z).toBeLessThan(wall.maxz)
  })

  it('collides with prop colliders as well as buildings', () => {
    const crate = createBox({
      minx: -0.5,
      maxx: 0.5,
      miny: 0,
      maxy: 1,
      minz: -2,
      maxz: -1,
    })
    const { player, input, system } = setup({
      box: crate,
      category: STRUCTURE_CATEGORIES.PROP,
    })
    player.yaw = 0
    input.down.add(INPUT_ACTIONS.FORWARD)

    for (let i = 0; i < 40; i++) system.update(0.05)

    expect(player.position.z).toBeCloseTo(crate.maxz + player.radius, 6)
    expect(player.position.x).toBeCloseTo(0, 6)
  })

  it('clamps the player inside the legacy world bounds on both axes', () => {
    const limit = WORLD_HALF_EXTENT - PLAYER_MOVEMENT.worldBoundMargin
    const { player, input, system } = setup()

    player.position.x = limit - 0.1
    player.yaw = -Math.PI / 2
    input.down.add(INPUT_ACTIONS.FORWARD)
    for (let i = 0; i < 10; i++) system.update(0.05)
    expect(player.position.x).toBe(limit)

    player.position.x = -limit + 0.1
    player.yaw = Math.PI / 2
    for (let i = 0; i < 10; i++) system.update(0.05)
    expect(player.position.x).toBe(-limit)

    player.position.z = limit - 0.1
    player.yaw = Math.PI
    for (let i = 0; i < 10; i++) system.update(0.05)
    expect(player.position.z).toBe(limit)

    player.position.z = -limit + 0.1
    player.yaw = 0
    for (let i = 0; i < 10; i++) system.update(0.05)
    expect(player.position.z).toBe(-limit)
  })

  it('disposes its references and becomes inert', () => {
    const { player, input, system } = setup()
    input.down.add(INPUT_ACTIONS.FORWARD)

    system.dispose()
    system.dispose()

    expect(system.disposed).toBe(true)
    expect(system.player).toBeNull()
    system.update(0.1)
    expect(player.position).toEqual({ x: 0, y: 0, z: 0 })
  })
})

describe('sprinting into a door', () => {
  const { sprintMultiplier, baseSpeed } = PLAYER_MOVEMENT
  const DT = 1 / 60

  function charge(
    keys: ('move-backward' | 'dash')[] | ('move-forward' | 'dash' | 'aim')[],
    { seconds = 1.5 } = {},
  ) {
    const door = createBox({
      kind: 'door',
      minx: -0.7,
      maxx: 0.7,
      miny: 0,
      maxy: 2.4,
      minz: 8,
      maxz: 8.1,
    })
    const context = setup({ box: door })
    const breaches: unknown[] = []
    context.events.on(PLAYER_EVENTS.DOOR_BREACHED, (payload) =>
      breaches.push(payload),
    )
    for (const key of keys) context.input.down.add(key)
    for (let t = 0; t < seconds; t += DT) context.system.update(DT)
    return { ...context, door, breaches }
  }

  it('runs faster while Shift is held going forward', () => {
    const { player } = charge([INPUT_ACTIONS.FORWARD, INPUT_ACTIONS.DASH], {
      seconds: DT / 2,
    })
    expect(player.movement.sprinting).toBe(true)
    expect(player.position.z).toBeCloseTo(baseSpeed * sprintMultiplier * DT)
  })

  it('does not sprint backwards or while aiming', () => {
    const { BACKWARD, FORWARD, DASH, AIM } = INPUT_ACTIONS
    for (const keys of [
      [BACKWARD, DASH],
      [FORWARD, DASH, AIM],
    ]) {
      const { player } = charge(keys, { seconds: DT / 2 })
      expect(player.movement.sprinting).toBe(false)
    }
  })

  it('breaks the door open and lets the player through', () => {
    const { player, door, breaches } = charge([
      INPUT_ACTIONS.FORWARD,
      INPUT_ACTIONS.DASH,
    ])
    expect(door.alive).toBe(false)
    expect(breaches).toHaveLength(1)
    expect(player.position.z).toBeGreaterThan(door.maxz)
    expect(player.movement.breach).toBeNull()
  })

  it('lands the shoulder about when the player reaches the door', () => {
    const context = charge([INPUT_ACTIONS.FORWARD, INPUT_ACTIONS.DASH], {
      seconds: 0,
    })
    const { player, door, system } = context
    while (door.alive) system.update(DT)
    expect(player.movement.breach).not.toBeNull()
    expect(door.minz - player.position.z).toBeLessThan(player.radius + 0.3)
  })

  it('stops a player who only walks', () => {
    const { player, door, breaches } = charge([INPUT_ACTIONS.FORWARD])
    expect(door.alive).toBe(true)
    expect(breaches).toHaveLength(0)
    expect(player.position.z).toBeCloseTo(door.minz - player.radius)
  })

  it('needs a run-up: pushing from against the door is not enough', () => {
    const context = charge([INPUT_ACTIONS.FORWARD])
    context.input.down.add(INPUT_ACTIONS.DASH)
    for (let t = 0; t < 1; t += DT) context.system.update(DT)
    expect(context.door.alive).toBe(true)
  })
})

describe('PlayerMovementSystem against bodies', () => {
  const body = (x: number, z: number, spawnT = 0): Body => ({
    position: { x, y: 0, z },
    radius: 0.46,
    height: 1.9,
    alive: true,
    spawnT,
  })

  function walk(bodies: Body[], dt = 1 / 30, steps = 30) {
    const { player, input, system } = setup({ bodies: () => bodies })
    player.position.x = player.position.z = 0
    input.down.add(INPUT_ACTIONS.FORWARD)
    for (let i = 0; i < steps; i++) system.update(dt)
    return player.position
  }

  it('stops the player short of a body it walks into', () => {
    expect(walk([body(0, 3)]).z).toBeCloseTo(3 - 1.26)
  })

  it('does not let one long step carry the player through', () => {
    expect(walk([body(0, 2)], 0.5, 1).z).toBeLessThan(2)
  })

  it('walks through a body still coming out of the ground', () => {
    expect(walk([body(0, 3, 0.3)]).z).toBeGreaterThan(4)
  })
})
