import { PLAYER_CONSTANTS, PLAYER_VIEWS, THIRD_PERSON_CAMERA } from "@/game/core/constants"

export { PLAYER_VIEWS }

/**
 * Body of the player: `eyeHeight` is the first-person eye, `headHeight` the
 * third-person pivot.
 */
export const PLAYER_DIMENSIONS = Object.freeze({
  radius: PLAYER_CONSTANTS.RADIUS,
  height: PLAYER_CONSTANTS.HEIGHT,
  eyeHeight: PLAYER_CONSTANTS.EYE_HEIGHT,
  headHeight: THIRD_PERSON_CAMERA.HEAD_HEIGHT,
})

/** Movement, jump and dash of the player. */
export const PLAYER_MOVEMENT = Object.freeze({
  maxHealth: PLAYER_CONSTANTS.MAX_HP,
  /** Running is the normal pace. */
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
  dashSpeed: 13,
  dashDuration: 0.2,
  dashInvulnerability: 0.28,
  dashCooldown: 2.8,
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
  /** Endurance a bar holds: what the sprint, the evades and the super-jump draw from. */
  staminaMax: 100,
  /** Endurance a sprint burns in a second: a full bar holds five seconds of it. */
  sprintStamina: 20,
  /** Endurance of a roll or a slide. */
  evadeStamina: 20,
  /** Endurance of the super-jump. */
  superJumpStamina: 20,
  /** Endurance rest gives back in a second, once the delay after a spend has passed. */
  staminaRegen: 35,
  staminaRegenDelay: 0.6,
  /** A bar run dry winds the player: sprinting takes this much of it back. */
  sprintStaminaMin: 15,
  worldBoundMargin: 2,
  landingTolerance: 0.001,
  /** Drop per frame that still counts as running down the relief. */
  slopeSnap: 0.3,
  groundLossTolerance: PLAYER_CONSTANTS.SUPPORT_TOLERANCE,
  hardLandingSpeed: -9,
  /** Share of the recoil lost per second. */
  recoilDecay: 10,
  walkPhaseRate: PLAYER_CONSTANTS.WALK_PHASE_RATE,
  idleBobRate: PLAYER_CONSTANTS.IDLE_BOB_RATE,
  walkPhaseDecay: PLAYER_CONSTANTS.WALK_PHASE_DECAY,
})

/** Mouse look, in radians per pixel and in radians. */
export const PLAYER_LOOK = Object.freeze({ sensitivity: 0.0022, pitchLimit: 1.35 })

/** Seconds the `landing` state lasts after a landing. */
export const PLAYER_LANDING_ANIMATION_TIME = 0.12

/**
 * Facts emitted by the player, input and movement systems on the EventBus.
 * All payloads are documented at their emission site.
 */
export const PLAYER_EVENTS = Object.freeze({
  SHIELD_BROKEN: "player-shield-broken",
  JUMPED: "player-jumped",
  SUPER_JUMPED: "player-super-jumped",
  DASHED: "player-dashed",
  LANDED: "player-landed",
  SLAM_IMPACT: "player-slam-impact",
  VIEW_CHANGED: "player-view-changed",
  INTERACTED: "player-interacted",
})
