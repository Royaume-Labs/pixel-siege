import { ENEMY_TUNING } from '../../data/enemy-behaviour-profiles.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import {
  PLAYER_EVENTS,
  PLAYER_LOOK,
} from '../../entities/player/player-state.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { InputSystem } from '../input/input-system.ts'
import type { PlayerPhysicsSystem } from './player-physics-system.ts'
import {
  boostSlideJump,
  evadeSpeed,
  readEvadeTaps,
  readSlideKey,
  slideOnLanding,
} from './player-evade.ts'
import { PLAYER_POSTURES } from '../../core/constants.ts'

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

/** Action, clip and length of each gesture. */
const GESTURES = [
  [INPUT_ACTIONS.FIST_BUMP, 'anim-gesture-fist-bump', 1.25],
  [INPUT_ACTIONS.TAUNT, 'anim-gesture-middle-finger', 1.75],
] as const

export interface PlayerMovementSystemOptions {
  /** The enemies on the field, which the player cannot walk through. */
  bodies?: () => readonly Body[]
  player: Player
  input: InputSystem
  physics: PlayerPhysicsSystem
  events: EventEmitter
}

/**
 * Player movement: mouse look, view toggle, jump/dash triggers and
 * horizontal displacement.
 *
 * One frame, in legacy order: apply the accumulated mouse look, handle the
 * view toggle, process the dash and jump edges (before timers, like the legacy
 * keydown handlers that ran before `updatePlayer`), tick the player timers,
 * integrate horizontal velocity, resolve horizontal collisions through
 * `PlayerPhysicsSystem` and finally let it apply gravity and landings.
 *
 * The system never duplicates collision formulas: it always goes through
 * `World.collideCircle` via the physics system.
 */
/** What stands in the way of the player. */
export interface Body {
  position: { x: number; y: number; z: number }
  radius: number
  height: number
  alive: boolean
  spawnT: number
}

/**
 * Stop the player at the bodies it walked into, on the side it came from
 * (`fromX`, `fromZ`), so that no step or dash carries it through one.
 */
function blockByBodies(
  player: Player,
  bodies: readonly Body[],
  fromX: number,
  fromZ: number,
) {
  const { position } = player
  for (const body of bodies) {
    // Still coming out of the ground, or jumped clean over.
    if (!body.alive || body.spawnT > 0) continue
    if (Math.abs(body.position.y - player.feetY) >= body.height) continue
    const min = body.radius + ENEMY_TUNING.playerGap
    let x = position.x - body.position.x
    let z = position.z - body.position.z
    const backX = fromX - body.position.x
    const backZ = fromZ - body.position.z
    const crossed = x * backX + z * backZ < 0
    if (!crossed && Math.hypot(x, z) >= min) continue
    if (crossed) {
      // Only a step that ran into the body counts, not one passing it by.
      const stepX = position.x - fromX
      const stepZ = position.z - fromZ
      const share = Math.max(
        0,
        Math.min(
          1,
          -(backX * stepX + backZ * stepZ) / (stepX * stepX + stepZ * stepZ),
        ),
      )
      if (Math.hypot(backX + stepX * share, backZ + stepZ * share) >= min)
        continue
      x = backX
      z = backZ
    }
    const distance = Math.hypot(x, z)
    if (distance <= 0.0001) continue
    position.x = body.position.x + (x / distance) * min
    position.z = body.position.z + (z / distance) * min
  }
}

export class PlayerMovementSystem {
  declare player: Player | null
  declare disposed: boolean
  declare events: EventEmitter | null
  declare physics: PlayerPhysicsSystem | null
  declare input: InputSystem | null
  declare look: { x: number; y: number }
  declare bodies: () => readonly Body[]

  constructor(
    {
      player,
      input,
      physics,
      events,
      bodies = () => [],
      // All are required: the empty default only serves the checks.
    }: PlayerMovementSystemOptions = {} as PlayerMovementSystemOptions,
  ) {
    if (!player) {
      throw new TypeError('PlayerMovementSystem requires a player')
    }
    if (!input) {
      throw new TypeError('PlayerMovementSystem requires an input system')
    }
    if (!physics) {
      throw new TypeError('PlayerMovementSystem requires a physics system')
    }
    if (!events || typeof events.emit !== 'function') {
      throw new TypeError('PlayerMovementSystem requires an event bus')
    }

    this.player = player
    this.input = input
    this.physics = physics
    this.events = events
    this.look = { x: 0, y: 0 }
    this.bodies = bodies
    this.disposed = false
  }

  /**
   * Advance the player by one frame.
   *
   * @param dt Clamped frame delta in seconds.
   */
  update(dt: number) {
    const player = this.player
    if (this.disposed || !player || !player.alive) return

    this.#applyLook(player)
    this.#handleViewToggle(player)
    this.#gesture(player, dt)
    this.#handleDash(player)
    this.#handleJump(player)
    readEvadeTaps(player, this.input!)
    const heading = this.#heading(player)
    readSlideKey(player, this.input!, heading.x, heading.z)
    this.#crouch(player)
    this.#tickTimers(player, dt)
    const { x, z } = player.position
    const step = this.#moveHorizontal(player, dt)

    // Before the walls, which have the last word.
    blockByBodies(player, this.bodies(), x, z)
    const height = player.feetY
    const support = this.physics!.resolveHorizontal(player)
    const landing = this.physics!.updateVertical(player, dt, support)
    if (landing && !landing.slamming) slideOnLanding(player, this.input!)
    // Going downhill holds a slide up.
    const { evade, onGround } = player.movement
    player.movement.uphill = onGround && player.feetY - height > 0.01
    if (evade?.kind === 'slide' && onGround && height - player.feetY > 0.01) {
      evade.time = Math.max(0, evade.time - dt * 0.8)
    }
    this.#updateSprint(
      player,
      dt,
      Math.hypot(player.position.x - x, player.position.z - z) > step / 2,
    )
  }

  /**
   * Movement axes from held keys, legacy order:
   * `mx = right - left`, `mz = forward - backward`.
   *
   */
  readAxes(): { mx: number; mz: number } {
    const mx =
      (this.input!.isDown(INPUT_ACTIONS.RIGHT) ? 1 : 0) -
      (this.input!.isDown(INPUT_ACTIONS.LEFT) ? 1 : 0)
    const mz =
      (this.input!.isDown(INPUT_ACTIONS.FORWARD) ? 1 : 0) -
      (this.input!.isDown(INPUT_ACTIONS.BACKWARD) ? 1 : 0)
    return { mx, mz }
  }

  dispose() {
    if (this.disposed) return
    this.player = null
    this.input = null
    this.physics = null
    this.events = null
    this.disposed = true
  }

  #applyLook(player: Player) {
    const look = this.input!.consumeLook(this.look)
    if (look.x === 0 && look.y === 0) return
    player.yaw -= look.x * PLAYER_LOOK.sensitivity
    player.pitch = clamp(
      player.pitch - look.y * PLAYER_LOOK.sensitivity,
      -PLAYER_LOOK.pitchLimit,
      PLAYER_LOOK.pitchLimit,
    )
  }

  #handleViewToggle(player: Player) {
    if (this.input!.wasPressed(INPUT_ACTIONS.TOGGLE_VIEW)) {
      player.toggleView()
    }
  }

  #handleDash(player: Player) {
    const movement = player.movement
    if (movement.canDash || !this.input!.isDown(INPUT_ACTIONS.DASH)) {
      movement.sprintLocked = false
    }
    if (!this.input!.wasPressed(INPUT_ACTIONS.DASH)) return
    if (!movement.canDash) movement.sprintLocked = true
    if (!player.alive || !movement.canDash || movement.evade) return

    const { mx, mz } = this.readAxes()
    const sy = Math.sin(player.yaw)
    const cy = Math.cos(player.yaw)
    let dx
    let dz
    if (mx !== 0 || mz !== 0) {
      const length = Math.hypot(mx, mz)
      dx = (mx * cy - mz * sy) / length
      dz = (-mx * sy - mz * cy) / length
    } else {
      dx = -sy
      dz = -cy
    }

    movement.startDash(dx, dz)
    player.invuln = Math.max(player.invuln, movement.config.dashInvulnerability)
    this.events!.emit(PLAYER_EVENTS.DASHED, {
      player,
      direction: { x: dx, z: dz },
    })
  }

  #handleJump(player: Player) {
    if (!this.input!.wasPressed(INPUT_ACTIONS.JUMP)) return
    const movement = player.movement
    // A jump cuts a slide short and leaves with its speed; a roll finishes.
    const sliding = movement.evade?.kind.startsWith('slide') ?? false
    if (movement.evade) {
      if (!sliding) return
      movement.evade = null
      movement.evadeCd = movement.config.evadeCooldown
    }
    if (this.physics!.jump(player) === 'jump' && sliding) {
      boostSlideJump(player)
    }
  }

  /** The slide key, held outside a slide, crouches. */
  #crouch(player: Player) {
    const { onGround, evade, breach } = player.movement
    const down =
      onGround && !evade && !breach && this.input!.isDown(INPUT_ACTIONS.SLIDE)
    if (down && player.posture === PLAYER_POSTURES.STANDING) {
      player.setPosture(PLAYER_POSTURES.CROUCHED)
    } else if (!down && player.posture === PLAYER_POSTURES.CROUCHED) {
      player.setPosture(PLAYER_POSTURES.STANDING)
    }
  }

  // A blocked player is not running: the run-up starts over.
  #updateSprint(player: Player, dt: number, advanced: boolean) {
    const movement = player.movement
    movement.sprintTime =
      movement.sprinting && advanced ? movement.sprintTime + dt : 0

    const breach = movement.breach
    if (!breach) return
    const config = movement.config
    breach.time += dt
    if (breach.door.alive && breach.time >= config.breachImpactTime) {
      breach.door.deactivate()
      this.events!.emit(PLAYER_EVENTS.DOOR_BREACHED, {
        player,
        door: breach.door,
        direction: { x: breach.x, z: breach.z },
      })
    }
    if (breach.time >= config.breachDuration) movement.breach = null
  }

  // Start the charge early enough for the shoulder to land on the door.
  #lookForDoor(player: Player, x: number, z: number, speed: number) {
    const movement = player.movement
    const config = movement.config
    if (movement.breach || movement.sprintTime < config.sprintRunUp) return
    const { position } = player
    const hit = this.physics!.world!.rayWorld?.(
      position.x,
      position.y + 1,
      position.z,
      x,
      0,
      z,
      player.radius + speed * config.breachImpactTime,
    )
    if (hit?.col?.kind !== 'door') return
    movement.breach = { door: hit.col, time: 0, x, z }
  }

  #tickTimers(player: Player, dt: number) {
    player.invuln = Math.max(0, player.invuln - dt)
    player.hurtT = Math.max(0, player.hurtT - dt)
    player.recoil = lerp(
      player.recoil,
      0,
      Math.min(1, dt * player.movement.config.recoilDecay),
    )
    player.landingTimer = Math.max(0, player.landingTimer - dt)
    player.movement.tick(dt)
  }

  /** World direction of the held keys, of length 1, or null length. */
  #heading(player: Player) {
    const { mx, mz } = this.readAxes()
    const length = Math.hypot(mx, mz) || 1
    const sy = Math.sin(player.yaw)
    const cy = Math.cos(player.yaw)
    return {
      x: (mx * cy - mz * sy) / length,
      z: (-mx * sy - mz * cy) / length,
    }
  }

  #moveHorizontal(player: Player, dt: number) {
    const movement = player.movement
    const config = movement.config
    const { mx, mz } = this.readAxes()
    const moving = mx !== 0 || mz !== 0

    const { x: wx, z: wz } = this.#heading(player)

    movement.sprinting =
      mz > 0 &&
      !movement.evade &&
      movement.onGround &&
      player.posture !== PLAYER_POSTURES.CROUCHED &&
      this.input!.isDown(INPUT_ACTIONS.DASH) &&
      !movement.sprintLocked &&
      !this.input!.isDown(INPUT_ACTIONS.AIM)

    // Legacy quirk: while dashing the speed multiplier is bypassed
    // (`6.4 * (P.dashT > 0 ? 1 : moveMul())`).
    const baseSpeed =
      config.baseSpeed *
      (movement.dashT > 0 ? 1 : movement.speedMultiplier) *
      (player.posture === PLAYER_POSTURES.CROUCHED
        ? config.crouchSpeedMultiplier
        : 1)
    const sprintSpeed = baseSpeed * config.sprintMultiplier
    const speed = movement.sprinting ? sprintSpeed : baseSpeed
    movement.accelerate(wx * speed, wz * speed, dt)
    let vx = movement.velocity.x
    let vz = movement.velocity.z
    if (movement.sprinting) this.#lookForDoor(player, wx, wz, speed)
    // The charge is committed until the shoulder lands.
    const charge = movement.breach?.door.alive ? movement.breach : null
    if (charge) {
      movement.sprinting = true
      vx = charge.x * sprintSpeed
      vz = charge.z * sprintSpeed
    }
    // An evade replaces the walk, and the walk resumes from a standstill.
    const evade = movement.evade
    if (evade) {
      const pace = evadeSpeed(player)
      vx = evade.x * pace
      vz = evade.z * pace
      // A slide hands its speed over, to the run or to a jump.
      const kept = evade.kind.startsWith('slide') ? 1 : 0
      movement.velocity.x = vx * kept
      movement.velocity.z = vz * kept
    }
    if (!movement.onGround) {
      vx *= config.airMoveFactor
      vz *= config.airMoveFactor
    }
    if (movement.dashT > 0) {
      vx += movement.dashDir.x * config.dashSpeed
      vz += movement.dashDir.z * config.dashSpeed
    }
    if (movement.forwardBoost > 0.01) {
      vx += movement.forwardBoostDir.x * movement.forwardBoost
      vz += movement.forwardBoostDir.z * movement.forwardBoost
      movement.forwardBoost = Math.max(
        0,
        movement.forwardBoost - dt * config.superJumpForwardDecay,
      )
    }

    // Thrown back by a blast.
    const { knock } = player
    if (knock) {
      vx += knock.x
      vz += knock.z
      knock.t -= dt
      if (knock.t <= 0) player.knock = null
    }

    player.position.x += vx * dt
    player.position.z += vz * dt

    movement.moving = moving
    if (moving && movement.onGround) {
      movement.walkPhase += dt * speed * config.walkPhaseRate
    } else {
      movement.walkPhase = lerp(
        movement.walkPhase,
        0,
        dt * config.walkPhaseDecay,
      )
    }
    movement.bobT +=
      dt * (moving ? speed * config.walkPhaseRate : config.idleBobRate)
    return Math.hypot(vx, vz) * dt
  }

  /** A gesture lasts its time, unless the player walks away from it. */
  #gesture(player: Player, dt: number) {
    for (const [action, clip, seconds] of GESTURES) {
      if (this.input!.wasPressed(action)) {
        player.gesture = { clip, left: seconds }
      }
    }
    const { gesture } = player
    if (!gesture) return
    gesture.left -= dt
    if (gesture.left <= 0 || player.movement.moving) player.gesture = null
  }
}
