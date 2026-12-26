import { clamp } from '../../../shared/utils/math.ts'
import { PLAYER_EVENTS, PLAYER_MOVEMENT } from '../../entities/player/player-state.ts'
import { WORLD_HALF_EXTENT } from '../../world/world-constants.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { CircleHit } from '../../world/collision/collision-queries.ts'

/** The queries of `World` the player systems use. */
export interface PhysicsWorld {
  collideCircle(
    pos: {
      x: number
      z: number
    },
    radius: number,
    feetY: number,
    bodyHeight: number,
    doResolve: boolean,
    out: CircleHit,
  ): CircleHit | null | undefined | void
  readonly halfExtent?: number
  /** The ground itself rises and falls. */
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
 * Gravity, support, jumps and landings of the player, through the collision
 * queries of `World`. `resolveHorizontal()` runs once the player has moved, then
 * `updateVertical()` with the support height it returned.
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
      throw new TypeError('PlayerPhysicsSystem requires a world exposing collideCircle()')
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

  /**
   * Push the player out of the walls and keep them inside the map.
   *
   * @returns Height that supports the feet, or `null`.
   */
  resolveHorizontal(player: Player): number | null {
    const result = this.world!.collideCircle(player.position, player.radius, player.feetY, player.height, true, this.collision)
    const target = result ?? this.collision
    player.position.x = clamp(player.position.x, -this.bounds, this.bounds)
    player.position.z = clamp(player.position.z, -this.bounds, this.bounds)
    return target.support
  }

  /**
   * Ground support height under the player, without moving it.
   *
   * @returns Support top, `0` for the ground plane.
   */
  supportAt(player: Player): number {
    const result = this.world!.collideCircle(player.position, player.radius, player.feetY, player.height, false, this.collision)
    const support = result?.support ?? null
    return support === null ? 0 : Math.max(0, support)
  }

  /**
   * First press on the ground: a jump. Second one in the air: a super-jump, with a
   * boost forward and a slam on landing.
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
   * Gravity, landing and ground snap for one frame. Gravity only runs in the air or
   * on the way up; walking off a support drops the player to the height below.
   *
   * @param supportTop Height returned by `resolveHorizontal()`, or `null`.
   * @returns What the landing was, or `null` without one.
   */
  updateVertical(player: Player, dt: number, supportTop: number | null): Landing | null {
    const movement = player.movement
    const config = movement.config
    const support = supportTop === null || supportTop === undefined ? 0 : Math.max(0, supportTop)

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
    } else if (movement.onGround && player.feetY > support + (this.world!.hasRelief ? config.slopeSnap : config.groundLossTolerance)) {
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

    // Facts for the sound, the camera and the blast of the slam.
    this.events!.emit(PLAYER_EVENTS.LANDED, { player, velocity: impactVelocity, hard, slamming })

    if (slamming) {
      this.events!.emit(PLAYER_EVENTS.SLAM_IMPACT, { player, x: player.position.x, y: support, z: player.position.z })
    }

    return { landed: true, hard, slamming }
  }
}
