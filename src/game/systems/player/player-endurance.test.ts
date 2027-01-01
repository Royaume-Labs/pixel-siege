import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { PlayerMovement, type PlayerMovementConfig } from "@/game/components/player/player-movement"
import { Player } from "@/game/entities/player/player"
import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { PlayerMovementSystem } from "@/game/systems/player/player-movement-system"
import { PlayerPhysicsSystem } from "@/game/systems/player/player-physics-system"
import { createBoxWorld, createStubInput } from "@/game/systems/player/player-test-world"

const DT = 1 / 60
const { FORWARD, DASH, JUMP } = INPUT_ACTIONS
const { staminaMax, sprintStamina, sprintStaminaMin, staminaRegen, staminaRegenDelay, superJumpStamina } = PLAYER_MOVEMENT
/** A bar that empties in two seconds of sprint. */
const FAST_DRAIN = { sprintStamina: staminaMax / 2 }

const setup = (movement: Partial<PlayerMovementConfig> = {}) => {
  const events = new EventBus()
  const world = createBoxWorld()
  const player = new Player({ id: 1, events, movement: new PlayerMovement({ acceleration: Infinity, deceleration: Infinity, ...movement }) })
  const input = createStubInput()
  const physics = new PlayerPhysicsSystem({ world, events })
  const system = new PlayerMovementSystem({ player, input, physics, events })
  /** Holds `keys` down, on top of those held already, for `seconds`. */
  const hold = (keys: readonly string[], seconds: number) => {
    for (const key of keys) input.down.add(key)

    for (let t = 0; t < seconds - DT / 2; t += DT) {
      system.update(DT)
      input.endFrame()
    }

    return player
  }
  /** Presses `key` once. */
  const press = (key: string) => {
    input.pressed.add(key as typeof FORWARD)
    system.update(DT)
    input.endFrame()
  }
  return { player, hold, press }
}

describe("endurance", () => {
  it("burns while sprinting, and not while walking", () => {
    const walking = setup().hold([FORWARD], 1)
    expect(walking.movement.stamina).toBe(staminaMax)

    const sprinting = setup().hold([FORWARD, DASH], 1)
    expect(sprinting.movement.stamina).toBeCloseTo(staminaMax - sprintStamina, 0)
  })

  it("refills once the delay after the last spend has passed", () => {
    const { player, hold } = setup(FAST_DRAIN)

    hold([FORWARD, DASH], 2.05)
    expect(player.movement.stamina).toBe(0)

    hold([], staminaRegenDelay / 2)
    expect(player.movement.stamina).toBe(0)

    hold([], staminaRegenDelay)
    expect(player.movement.stamina).toBeGreaterThan(0)
  })

  it("stops the sprint once the bar is empty, and takes it back with a share of endurance", () => {
    const { player, hold } = setup(FAST_DRAIN)

    hold([FORWARD, DASH], 2.1)
    expect(player.movement.winded).toBe(true)
    expect(player.movement.sprinting).toBe(false)

    // Forward and Shift are still held: the sprint waits for the share.
    hold([], staminaRegenDelay + 0.1)
    expect(player.movement.stamina).toBeGreaterThan(0)
    expect(player.movement.stamina).toBeLessThan(sprintStaminaMin)
    expect(player.movement.sprinting).toBe(false)

    hold([], sprintStaminaMin / staminaRegen)
    expect(player.movement.winded).toBe(false)
    expect(player.movement.sprinting).toBe(true)
  })

  it("gives the super-jump its cost, and refuses it without enough endurance", () => {
    const { player, press } = setup()

    press(JUMP)
    expect(player.movement.stamina).toBe(staminaMax)

    press(JUMP)
    expect(player.movement.superUsed).toBe(true)
    expect(player.movement.stamina).toBeCloseTo(staminaMax - superJumpStamina, 5)

    const tired = setup()
    tired.player.movement.stamina = superJumpStamina - 1
    tired.player.movement.staminaIdle = 0
    tired.press(JUMP)
    tired.press(JUMP)
    expect(tired.player.movement.superUsed).toBe(false)
    expect(tired.player.movement.stamina).toBe(superJumpStamina - 1)
  })
})
