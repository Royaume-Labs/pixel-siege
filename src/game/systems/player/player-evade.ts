import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import type { Player } from "@/game/entities/player/player"
import type { InputSystem } from "@/game/systems/input/input-system"
import type { EvadeKind } from "@/game/components/player/player-movement"

/** Each direction key, the evade its double tap starts and its local heading. */
const TAPS: readonly [string, EvadeKind, number, number][] = [
  // action, kind, right, forward
  [INPUT_ACTIONS.FORWARD, "roll-forward", 0, 1],
  [INPUT_ACTIONS.BACKWARD, "roll-backward", 0, -1],
  [INPUT_ACTIONS.LEFT, "slide-left", -1, 0],
  [INPUT_ACTIONS.RIGHT, "slide-right", 1, 0],
]

/**
 * Start a roll (forward, backward) or a side slide on the second tap of a
 * direction key, when the player stands free on the ground.
 */
export const readEvadeTaps = (player: Player, input: InputSystem) => {
  const movement = player.movement
  const config = movement.config

  for (const [action, kind, right, forward] of TAPS) {
    if (!input.wasPressed(action as Parameters<InputSystem["wasPressed"]>[0])) continue

    const since = movement.clock - (movement.lastTaps.get(kind) ?? -Infinity)
    movement.lastTaps.set(kind, movement.clock)

    if (since > config.doubleTapWindow) continue
    if (!movement.onGround || movement.isDashing || !movement.canEvade) continue
    // A roll or a slide costs endurance: without enough of it, the taps do nothing.
    if (!movement.spendStamina(config.evadeStamina)) continue

    const sin = Math.sin(player.yaw)
    const cos = Math.cos(player.yaw)
    movement.startEvade(kind, right * cos - forward * sin, -right * sin - forward * cos)
    movement.lastTaps.clear()
  }
}

/** Ground speed of the running evade, easing out towards its end. */
export const evadeSpeed = (player: Player) => {
  const { evade, config } = player.movement

  if (!evade) return 0

  const progress = evade.time / evade.duration
  const top = evade.kind.startsWith("roll") ? config.rollSpeed : evade.kind === "slide" ? config.groundSlideSpeed : config.slideSpeed
  return (evade.speed ?? top) * (1 - 0.4 * progress * progress)
}

/** Slide along the run, on the slide key. */
export const readSlideKey = (player: Player, input: InputSystem, x: number, z: number) => {
  const movement = player.movement

  if (!input.wasPressed(INPUT_ACTIONS.SLIDE)) return
  if (!movement.onGround || !movement.canEvade) return

  const length = Math.hypot(x, z)

  if (length === 0) return
  if (!movement.spendStamina(movement.config.evadeStamina)) return

  movement.startEvade("slide", x / length, z / length, carried(movement))
}

/** Speed a slide can carry over from what the player already had. */
const carried = (movement: Player["movement"]) => {
  const { config, velocity } = movement
  const speed = Math.hypot(velocity.x, velocity.z)
  return Math.min(config.slideSpeedCap, Math.max(config.groundSlideSpeed, speed))
}

/**
 * Landing with the slide key held slides again at once, with the speed of the
 * jump: slide, jump, slide keeps the pace.
 */
export const slideOnLanding = (player: Player, input: InputSystem) => {
  const movement = player.movement

  if (!input.isDown(INPUT_ACTIONS.SLIDE) || movement.evade) return

  const { x, z } = movement.velocity
  const speed = Math.hypot(x, z)

  if (speed < movement.config.baseSpeed * 0.8) return
  if (!movement.spendStamina(movement.config.evadeStamina)) return

  movement.startEvade("slide", x / speed, z / speed, carried(movement))
}

/** Jump out of a slide: faster, and higher when it was climbing. */
export const boostSlideJump = (player: Player) => {
  const movement = player.movement
  const { config, velocity } = movement
  const speed = Math.hypot(velocity.x, velocity.z)

  if (speed > 0) {
    const boosted = Math.min(config.slideSpeedCap, speed * config.slideJumpBoost)
    const ratio = Math.max(1, boosted / speed)
    velocity.x *= ratio
    velocity.z *= ratio
  }

  if (movement.uphill) player.vy *= config.rampJumpMultiplier
}
