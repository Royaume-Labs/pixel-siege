import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import type { InputAction } from "@/game/systems/input/input-bindings"
import { PlayerMovementSystem } from "@/game/systems/player/player-movement-system"
import { PlayerPhysicsSystem } from "@/game/systems/player/player-physics-system"
import { createBoxWorld, createStubInput } from "@/game/systems/player/player-test-world"

const DT = 1 / 60
const { FORWARD, BACKWARD, LEFT, RIGHT, JUMP } = INPUT_ACTIONS

const setup = () => {
  const events = new EventBus()
  const world = createBoxWorld()
  const player = new Player({ id: 1, events, yaw: 0 })
  const input = createStubInput()
  const physics = new PlayerPhysicsSystem({ world, events })
  const system = new PlayerMovementSystem({ player, input, physics, events })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds - DT / 2; t += DT) {
      system.update(DT)
      input.endFrame()
    }
  }
  const tap = (action: InputAction) => {
    input.pressed.add(action)
    input.down.add(action)
    run(DT)
    input.down.delete(action)
    run(DT)
  }
  return { world, player, input, run, tap }
}

describe("double tap evades", () => {
  it.each([
    [FORWARD, "roll-forward", 0, -1],
    [BACKWARD, "roll-backward", 0, 1],
    [LEFT, "slide-left", -1, 0],
    [RIGHT, "slide-right", 1, 0],
  ])("%s twice starts %s", (action, kind, x, z) => {
    const { player, tap, run } = setup()
    tap(action)
    expect(player.movement.evade).toBeNull()
    tap(action)
    expect(player.movement.evade?.kind).toBe(kind)
    const start = { ...player.position }
    run(1)
    expect(player.movement.evade).toBeNull()
    expect(Math.sign(Math.round(player.position.x - start.x))).toBe(x)
    expect(Math.sign(Math.round(player.position.z - start.z))).toBe(z)
  })

  it("ignores slow taps and taps of two directions", () => {
    const { player, tap, run } = setup()
    tap(FORWARD)
    run(PLAYER_MOVEMENT.doubleTapWindow)
    tap(FORWARD)
    tap(LEFT)
    expect(player.movement.evade).toBeNull()
  })

  it("needs the ground, blocks the jump and cools down", () => {
    const { player, tap, run, input } = setup()
    input.pressed.add(JUMP)
    run(DT)
    tap(FORWARD)
    tap(FORWARD)
    expect(player.movement.evade).toBeNull()

    run(1.5)
    tap(FORWARD)
    tap(FORWARD)
    input.pressed.add(JUMP)
    run(DT)
    expect(player.grounded).toBe(true)

    run(PLAYER_MOVEMENT.rollDuration)
    tap(FORWARD)
    tap(FORWARD)
    expect(player.movement.evade).toBeNull()
  })
})

describe("walk inertia", () => {
  it("reaches full speed and stops within a few frames", () => {
    const { player, input, run } = setup()
    input.down.add(FORWARD)
    run(DT)
    const first = -player.movement.velocity.z
    expect(first).toBeGreaterThan(0)
    expect(first).toBeLessThan(PLAYER_MOVEMENT.baseSpeed)
    run(0.2)
    expect(-player.movement.velocity.z).toBeCloseTo(PLAYER_MOVEMENT.baseSpeed)
    input.down.delete(FORWARD)
    run(0.2)
    expect(player.movement.velocity.z).toBeCloseTo(0)
  })
})

describe("slide key", () => {
  const { SLIDE } = INPUT_ACTIONS

  it("slides along the run, faster than it, then runs on", () => {
    const { player, input, run } = setup()
    input.down.add(FORWARD)
    run(0.3)
    input.pressed.add(SLIDE)
    run(0.1)
    expect(player.movement.evade?.kind).toBe("slide")
    expect(-player.movement.velocity.z).toBeGreaterThan(PLAYER_MOVEMENT.baseSpeed)
    run(1.5)
    expect(player.movement.evade).toBeNull()
    expect(-player.movement.velocity.z).toBeCloseTo(PLAYER_MOVEMENT.baseSpeed)
  })

  it("carries its speed into a jump", () => {
    const { player, input, run } = setup()
    input.down.add(FORWARD)
    run(0.3)
    input.pressed.add(SLIDE)
    run(0.1)
    input.pressed.add(JUMP)
    run(0.3)
    expect(player.movement.evade).toBeNull()
    expect(player.movement.onGround).toBe(false)
    expect(-player.movement.velocity.z).toBeGreaterThan(PLAYER_MOVEMENT.baseSpeed * 1.5)
  })

  it("needs a direction", () => {
    const { player, input, run } = setup()
    input.pressed.add(SLIDE)
    run(DT)
    expect(player.movement.evade).toBeNull()
  })
})

describe("relief", () => {
  // Ground falling towards -z, the way the player runs.
  const slope = () => {
    const context = setup()
    const { world } = context
    const collide = world.collideCircle.bind(world)
    world.collideCircle = (pos, ...rest) => {
      const result = collide(pos, ...rest)
      result.support = 40 + Math.min(0, pos.z * 0.3)
      return result
    }
    Object.defineProperty(world, "halfExtent", { value: 200 })
    Object.defineProperty(world, "hasRelief", { value: true })
    context.player.position.y = 40
    return context
  }

  it("runs down a slope without leaving the ground, and holds a slide", () => {
    const { player, input, run } = slope()
    input.down.add(FORWARD)
    run(0.5)
    expect(player.movement.onGround).toBe(true)
    input.pressed.add(INPUT_ACTIONS.SLIDE)
    run(PLAYER_MOVEMENT.groundSlideDuration + 0.2)
    expect(player.movement.onGround).toBe(true)
    expect(player.movement.evade?.kind).toBe("slide")
  })
})

describe("rivals movement", () => {
  const speed = (player: ReturnType<typeof setup>["player"]) => Math.hypot(player.movement.velocity.x, player.movement.velocity.z)

  it("leaves a slide faster by jumping, and slides again on landing", () => {
    const { player, input, run } = setup()
    input.down.add(FORWARD)
    run(0.3)
    input.pressed.add(INPUT_ACTIONS.SLIDE)
    run(0.1)
    const sliding = speed(player)
    input.pressed.add(INPUT_ACTIONS.JUMP)
    input.down.add(INPUT_ACTIONS.SLIDE)
    run(0.1)
    expect(speed(player)).toBeGreaterThan(sliding)
    const carried = speed(player)
    run(0.8)
    expect(player.movement.onGround).toBe(true)
    expect(player.movement.evade?.kind).toBe("slide")
    expect(player.movement.evade?.speed).toBeCloseTo(carried)
  })

  it("crouches on the held slide key and walks slower", () => {
    const { player, input, run } = setup()
    input.down.add(INPUT_ACTIONS.SLIDE)
    run(0.1)
    expect(player.posture).toBe("crouched")
    input.down.add(FORWARD)
    run(0.5)
    expect(speed(player)).toBeCloseTo(player.movement.config.baseSpeed / 2)
    input.down.delete(INPUT_ACTIONS.SLIDE)
    run(0.1)
    expect(player.posture).toBe("standing")
  })
})

describe("boost recharge", () => {
  it("gives no speed to a boost key pressed before the recharge", () => {
    const { player, input, run } = setup()
    const speed = () => Math.hypot(player.movement.velocity.x, player.movement.velocity.z)
    const press = () => {
      input.down.add(INPUT_ACTIONS.DASH)
      input.pressed.add(INPUT_ACTIONS.DASH)
    }
    input.down.add(FORWARD)
    press()
    run(0.5)
    expect(player.movement.sprinting).toBe(true)
    input.down.delete(INPUT_ACTIONS.DASH)
    run(0.5)
    press()
    run(0.5)
    expect(player.movement.sprinting).toBe(false)
    expect(speed()).toBeCloseTo(player.movement.config.baseSpeed)
  })
})

describe("the endurance of an evade", () => {
  const { evadeStamina, staminaMax } = PLAYER_MOVEMENT

  it("is spent by a roll, and nothing starts without enough of it", () => {
    const { player, tap } = setup()
    tap(FORWARD)
    tap(FORWARD)
    expect(player.movement.evade?.kind).toBe("roll-forward")
    expect(player.movement.stamina).toBeCloseTo(staminaMax - evadeStamina, 5)

    const tired = setup()
    tired.player.movement.stamina = evadeStamina - 1
    tired.player.movement.staminaIdle = 0
    tired.tap(FORWARD)
    tired.tap(FORWARD)
    expect(tired.player.movement.evade).toBeNull()
    expect(tired.player.movement.stamina).toBe(evadeStamina - 1)
  })
})
