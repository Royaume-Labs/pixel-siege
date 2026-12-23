import {
  PLAYER_EVENTS,
  PLAYER_MOVEMENT,
} from '../../entities/player/player-state.ts'
import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/**
 * Player physics: gravity, ground support, jumping, landing and collision
 * resolution against the world.
 *
 * Mirrors the legacy `updatePlayer` physics part and uses only the collision
 * API of `World` (Task 06) — no collision formula is duplicated here. The
 * system never computes horizontal velocity: `PlayerMovementSystem` calls
 * `resolveHorizontal()` once the horizontal displacement is applied, then
 * `updateVertical()` with the resulting support height.
 */
export class PlayerPhysicsSystem {
  declare world: any
  declare disposed: any
  declare collision: any
  declare events: null
  /**
   * @param {object} options
   * @param {{ collideCircle: Function, rayWorld?: Function }} options.world
   *   World collision owner (a `World` instance or a test double).
   * @param {{ emit: (eventName: string, payload: unknown) => void }} options.events
   */
  constructor({ world, events }: { world: { collideCircle: Function; rayWorld?: Function }; events: { emit: (eventName: string, payload: unknown) => void } } = {}) {
    if (!world || typeof world.collideCircle !== 'function') {
      throw new TypeError(
        'PlayerPhysicsSystem requires a world exposing collideCircle()',
      )
    }
    if (!events || typeof events.emit !== 'function') {
      throw new TypeError('PlayerPhysicsSystem requires an event bus')
    }

    this.world = world
    this.events = events
    /** Reusable collision result object (allocation-free hot path). */
    this.collision = { hit: false, support: null }
    this.disposed = false
  }

  /** Playable half size; follows the map the world currently holds. */
  get bounds() {
    const half = this.world?.halfExtent ?? WORLD_HALF_EXTENT
    return half - PLAYER_MOVEMENT.worldBoundMargin
  }

  /** Lowest support: the legacy ground plane, none on a map with relief. */
  get floor() {
    return this.world?.layout ? -Infinity : 0
  }

  /**
   * Resolve the player's horizontal position against world colliders and clamp
   * it to the legacy playable bounds `±(HALF - 2)`. Returns the support top
   * height detected at the current feet height, or `null`.
   *
   * @param {import('../../entities/player/player.ts').Player} player
   * @returns {number|null}
   */
  resolveHorizontal(player: import('../../entities/player/player.ts').Player): number | null {
    const result = this.world.collideCircle(
      player.position,
      player.radius,
      player.feetY,
      player.height,
      true,
      this.collision,
    )
    const target = result ?? this.collision
    player.position.x = clamp(player.position.x, -this.bounds, this.bounds)
    player.position.z = clamp(player.position.z, -this.bounds, this.bounds)
    return target.support
  }

  /**
   * Ground support height under the player, without moving it (legacy
   * `collideCircle(..., false)`).
   *
   * @param {import('../../entities/player/player.ts').Player} player
   * @returns {number} Support top, `0` for the ground plane.
   */
  supportAt(player: import('../../entities/player/player.ts').Player): number {
    const result = this.world.collideCircle(
      player.position,
      player.radius,
      player.feetY,
      player.height,
      false,
      this.collision,
    )
    const support = result?.support ?? null
    return support === null ? 0 : Math.max(this.floor, support)
  }

  /**
   * Normal jump or super-jump, preserving the legacy state machine:
   *
   * - grounded: vertical impulse `8.6`, consumes the ground jump;
   * - airborne with the first jump used and no super-jump yet: vertical
   *   impulse `9.8`, arms the slam (`slamming`) and applies the forward boost
   *   `7.2` along the player's facing direction.
   *
   * Emits `player-jumped` or `player-super-jumped` with `{ player }`.
   *
   * @param {import('../../entities/player/player.ts').Player} player
   * @returns {'jump'|'super-jump'|null}
   */
  jump(player: import('../../entities/player/player.ts').Player): 'jump' | 'super-jump' | null {
    if (!player.alive) return null
    const movement = player.movement
    const config = movement.config

    if (movement.onGround) {
      player.vy = config.jumpImpulse
      movement.beginJump()
      this.events.emit(PLAYER_EVENTS.JUMPED, { player })
      return 'jump'
    }

    if (movement.jumps === 1 && !movement.superUsed) {
      player.vy = config.superJumpImpulse
      const fx = -Math.sin(player.yaw)
      const fz = -Math.cos(player.yaw)
      movement.beginSuperJump(fx, fz)
      this.events.emit(PLAYER_EVENTS.SUPER_JUMPED, { player })
      return 'super-jump'
    }

    return null
  }

  /**
   * Apply gravity, vertical movement, landing and ground snap for one frame.
   *
   * Legacy sequence: gravity only runs when airborne or moving up; landing
   * happens when the feet reach the support with a non-positive vertical
   * speed; walking off a support drops the player to the supported height.
   *
   * @param {import('../../entities/player/player.ts').Player} player
   * @param {number} dt Seconds.
   * @param {number|null} supportTop Support height returned by
   *   `resolveHorizontal()`, `null` when nothing supports the feet.
   * @returns {{ landed: boolean, hard: boolean, slamming: boolean }|null}
   *   Landing summary, or `null` when no landing happened.
   */
  updateVertical(player: import('../../entities/player/player.ts').Player, dt: number, supportTop: number | null): { landed: boolean; hard: boolean; slamming: boolean } | null {
    const movement = player.movement
    const config = movement.config
    const support =
      supportTop === null || supportTop === undefined
        ? 0
        : Math.max(this.floor, supportTop)

    if (!movement.onGround || player.vy > 0) {
      player.vy -= config.gravity * dt
      player.feetY += player.vy * dt
      movement.airTime += dt
    } else {
      movement.airTime = 0
    }

    let landing = null
    if (player.feetY <= support + config.landingTolerance && player.vy <= 0) {
      if (!movement.onGround) {
        landing = this.#land(player, support)
      }
      player.feetY = support
      player.vy = 0
      movement.markGrounded()
    } else if (
      movement.onGround &&
      player.feetY > support + config.groundLossTolerance
    ) {
      movement.onGround = false
    }

    // Walking down a slope keeps the feet on it.
    if (this.world.layout && movement.onGround && player.feetY > support) {
      player.feetY = support
    }

    return landing
  }

  /**
   * Release the collision references. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.world = null
    this.events = null
    this.disposed = true
  }

  #land(player: { movement: any; vy: any; markLanded: () => void; position: { x: any; z: any } }, support: any) {
    const movement = player.movement
    const impactVelocity = player.vy
    const slamming = movement.slamming
    const hard = slamming || impactVelocity < movement.config.hardLandingSpeed

    if (slamming) movement.slamming = false
    player.markLanded()

    // Facts for future systems (FX, audio, combat blast, camera shake).
    this.events.emit(PLAYER_EVENTS.LANDED, {
      player,
      velocity: impactVelocity,
      hard,
      slamming,
    })
    if (slamming) {
      this.events.emit(PLAYER_EVENTS.SLAM_IMPACT, {
        player,
        x: player.position.x,
        y: support,
        z: player.position.z,
      })
    }

    return { landed: true, hard, slamming }
  }
}
