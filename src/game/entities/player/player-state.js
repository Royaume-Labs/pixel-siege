/**
 * Player constants and state identifiers mirrored from the legacy game.
 *
 * Every numeric value is the legacy formula constant that must stay
 * bit-for-bit identical until the migration is validated. Named here so no
 * player system contains an inline magic number.
 */

/**
 * Physical dimensions of the player body. The collision circle uses `radius`
 * and `height` (legacy `collideCircle(P.pos, 0.4, P.feetY, 1.78, true)`), the
 * camera uses `eyeHeight` for the first-person eye and `headHeight` for the
 * third-person pivot.
 */
export const PLAYER_DIMENSIONS = Object.freeze({
  radius: 0.4,
  height: 1.78,
  eyeHeight: 1.64,
  headHeight: 1.55,
})

/**
 * Movement, physics and dash constants (legacy `updatePlayer`, `doDash`,
 * `moveMul`, `dashCD`).
 */
export const PLAYER_MOVEMENT = Object.freeze({
  maxHealth: 100,
  baseSpeed: 6.4,
  airMoveFactor: 0.8,
  gravity: 25,
  jumpImpulse: 8.6,
  superJumpImpulse: 9.8,
  superJumpForwardSpeed: 7.2,
  superJumpForwardDecay: 14,
  dashSpeed: 13,
  dashDuration: 0.2,
  dashInvulnerability: 0.28,
  dashCooldown: 2.8,
  dashCooldownReduced: 1.4,
  dashMoveFactor: 1.9,
  worldBoundMargin: 2,
  landingTolerance: 0.001,
  groundLossTolerance: 0.06,
  hardLandingSpeed: -9,
})

/**
 * Legacy mouse look values (`mouseSens`, pitch clamp `-1.35..1.35`).
 */
export const PLAYER_LOOK = Object.freeze({
  sensitivity: 0.0022,
  pitchLimit: 1.35,
})

/**
 * Camera view identifiers stored on the player (`view` state read by the
 * camera controller and the render layer).
 */
export const PLAYER_VIEWS = Object.freeze({
  FIRST_PERSON: 'first-person',
  THIRD_PERSON: 'third-person',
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
  JUMPED: 'player-jumped',
  SUPER_JUMPED: 'player-super-jumped',
  DASHED: 'player-dashed',
  LANDED: 'player-landed',
  SLAM_IMPACT: 'player-slam-impact',
  VIEW_CHANGED: 'player-view-changed',
  INTERACTED: 'player-interacted',
})
