import {
  PLAYER_CONSTANTS,
  PLAYER_VIEWS,
  THIRD_PERSON_CAMERA,
} from '../../core/constants.ts'

/**
 * Player constants and state identifiers mirrored from the legacy game.
 *
 * Values shared with the other layers (`PLAYER_CONSTANTS`, `PLAYER_VIEWS`,
 * `THIRD_PERSON_CAMERA`) live in `core/constants.ts` and are reused here, so
 * this module only adds the player-specific constants that have no other
 * owner. Every numeric value is the legacy formula constant that must stay
 * bit-for-bit identical until the migration is validated.
 */

export { PLAYER_VIEWS }

/**
 * Physical dimensions of the player body. The collision circle uses `radius`
 * and `height` (legacy `collideCircle(P.pos, 0.4, P.feetY, 1.78, true)`), the
 * camera uses `eyeHeight` for the first-person eye and `headHeight` for the
 * third-person pivot.
 */
export const PLAYER_DIMENSIONS = Object.freeze({
  radius: PLAYER_CONSTANTS.RADIUS,
  height: PLAYER_CONSTANTS.HEIGHT,
  eyeHeight: PLAYER_CONSTANTS.EYE_HEIGHT,
  headHeight: THIRD_PERSON_CAMERA.HEAD_HEIGHT,
})

/**
 * Movement, physics and dash constants (legacy `updatePlayer`, `doDash`,
 * `moveMul`, `dashCD`). The base movement values come from `PLAYER_CONSTANTS`;
 * the dash, super-jump, slam and boundary values are legacy constants with no
 * other owner.
 */
export const PLAYER_MOVEMENT = Object.freeze({
  maxHealth: PLAYER_CONSTANTS.MAX_HP,
  /** Running is the normal pace: quicker than the legacy walk. */
  baseSpeed: PLAYER_CONSTANTS.BASE_SPEED * 1.12,
  /** A jump keeps the pace of the run-up. */
  airMoveFactor: 1,
  gravity: PLAYER_CONSTANTS.GRAVITY,
  jumpImpulse: PLAYER_CONSTANTS.JUMP_VELOCITY,
  superJumpImpulse: 9.8,
  superJumpForwardSpeed: 7.2,
  superJumpForwardDecay: 14,
  /** Sprint is Shift held while running forward; the press still dashes. */
  sprintMultiplier: 1.5,
  /** Seconds of sprint needed before a door gives way. */
  sprintRunUp: 0.25,
  /** Shoulder impact and length of the `anim-door-breach` clip, in seconds. */
  breachImpactTime: 0.25,
  breachDuration: 0.58,
  dashSpeed: 13,
  dashDuration: 0.2,
  dashInvulnerability: 0.28,
  dashCooldown: 2.8,
  /** Reduced dash cooldown used by the future cooldown-reduction mod. */
  dashCooldownReduced: 1.4,
  /** Future `moveMul()` speed multiplier used by movement modifiers. */
  dashMoveFactor: 1.9,
  /** Ground speed gained and lost per second: short, but never a snap. */
  acceleration: 90,
  deceleration: 90,
  /** Speed lost per second, on the ground, above the running speed. */
  overspeedDecay: 9,
  /** The slide of the slide key: a burst that eases out. */
  groundSlideDuration: 0.75,
  groundSlideSpeed: 13,
  /** A slide jump adds to the speed it leaves with, up to the chain cap. */
  slideJumpBoost: 1.1,
  slideSpeedCap: 15.5,
  /** Jumping out of a slide up a slope launches higher. */
  rampJumpMultiplier: 1.35,
  crouchSpeedMultiplier: 0.5,
  /** Seconds between two taps of a direction for a roll or a side slide. */
  doubleTapWindow: 0.28,
  rollDuration: 0.62,
  rollSpeed: 10,
  slideDuration: 0.55,
  slideSpeed: 11,
  /** Seconds after an evade before the next one. */
  evadeCooldown: 0.35,
  worldBoundMargin: 2,
  landingTolerance: 0.001,
  /** Drop per frame that still counts as running down the relief. */
  slopeSnap: 0.3,
  groundLossTolerance: PLAYER_CONSTANTS.SUPPORT_TOLERANCE,
  hardLandingSpeed: -9,
  /** Legacy `P.recoil = lerp(P.recoil, 0, Math.min(1, dt * 10))`. */
  recoilDecay: 10,
  walkPhaseRate: PLAYER_CONSTANTS.WALK_PHASE_RATE,
  idleBobRate: PLAYER_CONSTANTS.IDLE_BOB_RATE,
  walkPhaseDecay: PLAYER_CONSTANTS.WALK_PHASE_DECAY,
})

/**
 * Legacy mouse look values (`mouseSens`, pitch clamp `-1.35..1.35`).
 */
export const PLAYER_LOOK = Object.freeze({
  sensitivity: 0.0022,
  pitchLimit: 1.35,
})

/**
 * Animation states exposed by `Player.animationState` for the future
 * animation layer. They are state labels only: no animation clip is loaded or
 * played in this task.
 */
export const PLAYER_ANIMATION_STATES = Object.freeze({
  IDLE: 'idle',
  WALKING: 'walking',
  RUNNING: 'running',
  JUMPING: 'jumping',
  FALLING: 'falling',
  LANDING: 'landing',
  DASHING: 'dashing',
  SLAMMING: 'slamming',
})

/**
 * How long the transient `landing` animation state stays active after a
 * landing, in seconds. Not a legacy value: legacy has no animation state, the
 * render layer only played a landing effect on the same frame.
 */
export const PLAYER_LANDING_ANIMATION_TIME = 0.12

/**
 * Facts emitted by the player, input and movement systems on the EventBus.
 * All payloads are documented at their emission site.
 */
export const PLAYER_EVENTS = Object.freeze({
  SHIELD_BROKEN: 'player-shield-broken',
  JUMPED: 'player-jumped',
  SUPER_JUMPED: 'player-super-jumped',
  DASHED: 'player-dashed',
  /** `{ player, door, direction }`: a shoulder charge broke a door open. */
  DOOR_BREACHED: 'player-door-breached',
  LANDED: 'player-landed',
  SLAM_IMPACT: 'player-slam-impact',
  VIEW_CHANGED: 'player-view-changed',
  INTERACTED: 'player-interacted',
})
