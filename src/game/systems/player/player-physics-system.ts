import {
  PLAYER_EVENTS,
  PLAYER_MOVEMENT,
} from '../../entities/player/player-state.ts'
import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { BreachDoor } from '../../components/player/player-movement.ts'
import type { CircleHit } from '../../world/collision/collision-queries.ts'

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/** The queries of `World` the player systems use. */
export interface PhysicsWorld {
  collideCircle(
    pos: { x: number; z: number },
    radius: number,
    feetY: number,
    bodyHeight: number,
    doResolve: boolean,
    out: CircleHit,
  ): CircleHit | null | undefined | void
  rayWorld?(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
  ): { col: (BreachDoor & { kind: string }) | null } | null | undefined
  readonly halfExtent?: number
  /** Set on a map with relief. */
  readonly layout?: unknown
  readonly hasRelief?: boolean
}

export interface PlayerPhysicsSystemOptions {
  world: PhysicsWorld
  events: EventEmitter
}

export interface Landing {
  landed: boolean
  hard: boolean
  slamming: boolean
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
  declare world: PhysicsWorld | null
  declare disposed: boolean
  declare collision: CircleHit
  declare events: EventEmitter | null
  /**
   * @param options.world
   *   World collision owner (a `World` instance or a test double).
   */
  constructor(
    {
      world,
      events,
      // Both are required: the empty default only serves the checks.
    }: PlayerPhysicsSystemOptions = {} as PlayerPhysicsSystemOptions,
  ) {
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
   */
  resolveHorizontal(player: Player): number | null {
    const result = this.world!.collideCircle(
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
   * @returns Support top, `0` for the ground plane.
   */
  supportAt(player: Player): number {
    const result = this.world!.collideCircle(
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
   */
  jump(player: Player): 'jump' | 'super-jump' | null {
    if (!player.alive) return null
    const movement = player.movement
    const config = movement.config

    if (movement.onGround) {
      player.vy = config.jumpImpulse
      movement.beginJump()
      this.events!.emit(PLAYER_EVENTS.JUMPED, { player })
      return 'jump'
    }

    if (movement.jumps === 1 && !movement.superUsed) {
      player.vy = config.superJumpImpulse
      const fx = -Math.sin(player.yaw)
      const fz = -Math.cos(player.yaw)
      movement.beginSuperJump(fx, fz)
      this.events!.emit(PLAYER_EVENTS.SUPER_JUMPED, { player })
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
   * @param dt Seconds.
   * @param supportTop Support height returned by
   *   `resolveHorizontal()`, `null` when nothing supports the feet.
   * @returns
   *   Landing summary, or `null` when no landing happened.
   */
  updateVertical(
    player: Player,
    dt: number,
    supportTop: number | null,
  ): Landing | null {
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
      player.feetY >
        support +
          (this.world!.hasRelief
            ? config.slopeSnap
            : config.groundLossTolerance)
    ) {
      movement.onGround = false
    }

    // Walking down a slope keeps the feet on it.
    if (this.world!.hasRelief && movement.onGround && player.feetY > support) {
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

  #land(player: Player, support: number) {
    const movement = player.movement
    const impactVelocity = player.vy
    const slamming = movement.slamming
    const hard = slamming || impactVelocity < movement.config.hardLandingSpeed

    if (slamming) movement.slamming = false
    player.markLanded()

    // Facts for future systems (FX, audio, combat blast, camera shake).
    this.events!.emit(PLAYER_EVENTS.LANDED, {
      player,
      velocity: impactVelocity,
      hard,
      slamming,
    })
    if (slamming) {
      this.events!.emit(PLAYER_EVENTS.SLAM_IMPACT, {
        player,
        x: player.position.x,
        y: support,
        z: player.position.z,
      })
    }

    return { landed: true, hard, slamming }
  }
}
