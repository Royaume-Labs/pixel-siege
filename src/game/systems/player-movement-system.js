import { PLAYER_CONSTANTS } from '../core/constants.js'

/**
 * Default ground support query: a flat ground plane at `y = 0`. It stands in
 * for the world collision query until the world and collision systems exist;
 * they pass their own `querySupport(player)` returning the support height (or
 * `null` when nothing carries the player).
 */
function flatGround() {
  return 0
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

/**
 * Applies player movement intentions to the player body, preserving the
 * legacy `updatePlayer` kinematics: yaw-relative normalized movement, the
 * grounded/air speed factor, gravity `25`, the jump impulse `8.6`, ground
 * support snapping and the walk cycle clocks read by the character
 * representation.
 *
 * Dash, super-jump, slam, weapons, enemy stomping, collision resolution and
 * world bounds stay in the gameplay tasks that introduce their inputs and
 * collaborators; this system only moves the player body.
 */
export class PlayerMovementSystem {
  /**
   * @param {object} dependencies
   * @param {import('../entities/player.js').Player} dependencies.player
   * @param {(player: import('../entities/player.js').Player) => (number | null)} [dependencies.querySupport]
   *   Returns the support height under the player, or `null` when none.
   */
  constructor({ player, querySupport = flatGround } = {}) {
    if (!player) {
      throw new TypeError('PlayerMovementSystem requires a player')
    }
    if (typeof querySupport !== 'function') {
      throw new TypeError(
        'PlayerMovementSystem querySupport must be a function',
      )
    }
    this.player = player
    this.querySupport = querySupport
  }

  /**
   * Advance the player body by `dt` seconds.
   *
   * @param {number} dt Frame delta in seconds.
   */
  update(dt) {
    if (!Number.isFinite(dt) || dt < 0) {
      throw new RangeError(
        'PlayerMovementSystem dt must be a non-negative finite number',
      )
    }
    const player = this.player
    if (!player.alive) return

    const { velocity } = player
    let mx = player.moveIntent.x
    let mz = player.moveIntent.z
    const sinYaw = Math.sin(player.yaw)
    const cosYaw = Math.cos(player.yaw)
    let worldX = 0
    let worldZ = 0
    if (mx || mz) {
      const length = Math.hypot(mx, mz)
      mx /= length
      mz /= length
      worldX = mx * cosYaw - mz * sinYaw
      worldZ = -mx * sinYaw - mz * cosYaw
    }

    const baseSpeed = PLAYER_CONSTANTS.BASE_SPEED
    let vx = worldX * baseSpeed
    let vz = worldZ * baseSpeed
    if (!player.grounded) {
      vx *= PLAYER_CONSTANTS.AIR_MOVE_FACTOR
      vz *= PLAYER_CONSTANTS.AIR_MOVE_FACTOR
    }
    velocity.x = vx
    velocity.z = vz
    player.position.x += vx * dt
    player.position.z += vz * dt

    const moving = Boolean(mx || mz)
    player.moving = moving
    if (moving && player.grounded) {
      player.walkPhase += dt * baseSpeed * PLAYER_CONSTANTS.WALK_PHASE_RATE
    } else {
      player.walkPhase = lerp(
        player.walkPhase,
        0,
        Math.min(1, dt * PLAYER_CONSTANTS.WALK_PHASE_DECAY),
      )
    }
    player.bobTime +=
      dt *
      (moving
        ? baseSpeed * PLAYER_CONSTANTS.WALK_PHASE_RATE
        : PLAYER_CONSTANTS.IDLE_BOB_RATE)

    if (player.jumpIntent) {
      if (player.grounded) {
        velocity.y = PLAYER_CONSTANTS.JUMP_VELOCITY
        player.grounded = false
      }
      player.jumpIntent = false
    }

    const supportResult = this.querySupport(player)
    const support =
      supportResult === null || supportResult === undefined
        ? 0
        : Math.max(0, supportResult)

    if (!player.grounded || velocity.y > 0) {
      velocity.y -= PLAYER_CONSTANTS.GRAVITY * dt
      player.position.y += velocity.y * dt
    }

    // Walking down a slope keeps the feet on it.
    const onSlope =
      player.grounded &&
      player.position.y - support <= PLAYER_CONSTANTS.SUPPORT_TOLERANCE
    if ((onSlope || player.position.y <= support + 0.001) && velocity.y <= 0) {
      player.position.y = support
      velocity.y = 0
      player.grounded = true
    } else if (
      player.grounded &&
      player.position.y > support + PLAYER_CONSTANTS.SUPPORT_TOLERANCE
    ) {
      player.grounded = false
    }

    if (
      player.grounded &&
      Math.abs(player.position.y - support) >
        PLAYER_CONSTANTS.SUPPORT_TOLERANCE &&
      player.position.y > support
    ) {
      player.position.y = support
    }
  }
}
