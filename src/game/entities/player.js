import {
  PLAYER_CONSTANTS,
  PLAYER_POSTURES,
  PLAYER_VIEWS,
} from '../core/constants.js'
import {
  CHARACTER_BODIES,
  DEFAULT_CHARACTER_BODY,
} from '../data/character-bodies.js'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../data/hair-dyes.js'
import { Actor } from './actor.js'

const VALID_VIEWS = new Set(Object.values(PLAYER_VIEWS))
const VALID_POSTURES = new Set(Object.values(PLAYER_POSTURES))

/**
 * The player actor.
 *
 * Owns the body transform, the view state and the movement state that the
 * movement, camera and rendering layers read. The player never reads input,
 * never owns the camera and never writes the HUD: `InputSystem` will produce
 * intentions into `moveIntent` / `jumpIntent`, `PlayerMovementSystem` applies
 * them and the camera controller follows `position`, `yaw` and `pitch`.
 */
export class Player extends Actor {
  /**
   * @param {object} options
   * @param {number} options.id Identifier unique within a run, never zero.
   * @param {{ x: number, y: number, z: number }} [options.position] Feet position.
   * @param {{ emit: (eventName: string, payload: unknown) => void }} options.events
   * @param {number} [options.maxHp]
   * @param {string} [options.body] Id of a `CHARACTER_BODIES` entry.
   * @param {string} [options.hairDye] Id of a `HAIR_DYES` entry.
   */
  constructor({
    id,
    position = { x: 0, y: 0, z: 0 },
    events,
    maxHp = PLAYER_CONSTANTS.MAX_HP,
    body = DEFAULT_CHARACTER_BODY,
    hairDye = DEFAULT_HAIR_DYE,
  }) {
    if (!Object.hasOwn(CHARACTER_BODIES, body)) {
      throw new RangeError(`Unknown character body: "${body}"`)
    }
    super({ id, type: 'player', position, maxHp, events })

    if (!Object.hasOwn(HAIR_DYES, hairDye)) {
      throw new RangeError(`Unknown hair dye: "${hairDye}"`)
    }
    this.hairDye = hairDye
    /** Appearance only: every body has the same collider and stats. */
    this.body = body
    this.radius = PLAYER_CONSTANTS.RADIUS
    this.height = PLAYER_CONSTANTS.HEIGHT
    this.yaw = 0
    this.pitch = 0
    /** Vertical and horizontal velocity in m/s; `velocity.y` is the legacy `vy`. */
    this.velocity = { x: 0, y: 0, z: 0 }
    this.grounded = true
    /** Movement intention in local axes: `x` strafe (-1..1), `z` forward (-1..1). */
    this.moveIntent = { x: 0, z: 0 }
    /** One-shot jump intention, consumed by the movement system. */
    this.jumpIntent = false
    /** Whether the player was moving on the last movement update. */
    this.moving = false
    /** Locomotion cycle values read by the character representation. */
    this.walkPhase = 0
    this.bobTime = 0
    this.viewMode = PLAYER_VIEWS.THIRD_PERSON
    this.posture = PLAYER_POSTURES.STANDING
  }

  /**
   * Height of the feet above the ground plane, in metres.
   *
   * @returns {number}
   */
  get feetY() {
    return this.position.y
  }

  /**
   * Switch the camera view.
   *
   * @param {string} mode One of `PLAYER_VIEWS`.
   */
  setViewMode(mode) {
    if (!VALID_VIEWS.has(mode)) {
      throw new RangeError(`Unknown player view mode: "${mode}"`)
    }
    this.viewMode = mode
  }

  /**
   * Toggle between first and third person, as the legacy `toggleView`.
   *
   * @returns {string} The new view mode.
   */
  toggleView() {
    this.setViewMode(
      this.viewMode === PLAYER_VIEWS.FIRST_PERSON
        ? PLAYER_VIEWS.THIRD_PERSON
        : PLAYER_VIEWS.FIRST_PERSON,
    )
    return this.viewMode
  }

  /**
   * Whether the camera and the character representation are in first-person
   * mode. A dead player always uses the first-person view, as in the legacy
   * `updateCamera` (`G.view === 0 || P.dead`).
   *
   * @returns {boolean}
   */
  isFirstPersonView() {
    return this.viewMode === PLAYER_VIEWS.FIRST_PERSON || !this.alive
  }

  /**
   * Set the posture the character representation must follow.
   *
   * @param {string} posture One of `PLAYER_POSTURES`.
   */
  setPosture(posture) {
    if (!VALID_POSTURES.has(posture)) {
      throw new RangeError(`Unknown player posture: "${posture}"`)
    }
    this.posture = posture
  }
}
