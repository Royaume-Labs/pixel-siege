/**
 * Maximum frame delta accepted by the game loop, in seconds (legacy clamp).
 */
export const MAX_DELTA_TIME = 0.05

/**
 * Fallback frame delta used when a frame timestamp does not advance
 * (legacy `if (!(dt > 0)) dt = 0.016`).
 */
export const DEFAULT_DELTA_TIME = 0.016

/**
 * Game state identifiers handled by the orchestrator.
 */
export const GAME_STATES = Object.freeze({
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  MODS: 'mods',
  END: 'end',
  /** The launcher asks for coordinates; the run is frozen meanwhile. */
  TARGETING: 'targeting',
  SHOP: 'shop',
})

export type GameState = (typeof GAME_STATES)[keyof typeof GAME_STATES]

/**
 * Event names emitted by the core infrastructure.
 */
export const CORE_EVENTS = Object.freeze({
  GAME_STATE_CHANGED: 'game-state-changed',
  /** Emitted when the player character model fails to load (`{ error }`). */
  PLAYER_VIEW_ERROR: 'player-view-error',
  /** Read-only HUD snapshot of the run, about ten times a second. */
  HUD_UPDATED: 'hud-updated',
  /** `{ weaponId }`: the local player killed with that weapon. */
  WEAPON_KILL: 'weapon-kill',
  /** A zombie has come into the run: `{ kind, wave }`. */
  ZOMBIE_SEEN: 'zombie-seen',
  ZOMBIE_KILLED: 'zombie-killed',
  /** The player asked to type a chat line. */
  CHAT_REQUESTED: 'chat-requested',
  VOICE_TOGGLE_REQUESTED: 'voice-toggle-requested',
  /** The mute key was pressed; the interface owns the setting. */
  MUTE_TOGGLED: 'mute-toggled',
})

/** Seconds between two HUD snapshots. */
export const HUD_INTERVAL = 0.1

/** Seconds a dead player waits before coming back at the spawn. */
export const RESPAWN_SECONDS = 4

/**
 * Player body and movement constants, preserved from the legacy game
 * (`updatePlayer`, `buildPlayerModel`, `startGame`). Body height and radius
 * match the character production contract in `docs/character-production-rules.md`.
 */
export const PLAYER_CONSTANTS = Object.freeze({
  MAX_HP: 100,
  RADIUS: 0.4,
  HEIGHT: 1.78,
  EYE_HEIGHT: 1.64,
  BASE_SPEED: 6.4,
  AIR_MOVE_FACTOR: 0.8,
  GRAVITY: 25,
  JUMP_VELOCITY: 8.6,
  SUPPORT_TOLERANCE: 0.06,
  WALK_PHASE_RATE: 1.7,
  IDLE_BOB_RATE: 1.5,
  WALK_PHASE_DECAY: 6,
})

/**
 * Camera views of the player. `third-person` is the legacy default
 * (`G.view = 1`); `first-person` matches legacy `G.view = 0`.
 */
export const PLAYER_VIEWS = Object.freeze({
  FIRST_PERSON: 'first-person',
  THIRD_PERSON: 'third-person',
})

/**
 * Out-of-view posture states the character representation must follow. The
 * gameplay rules that drive them (crouch, slide, roll, prone) are not part of
 * the legacy game and will be introduced by their own gameplay task; the
 * player exposes the state and the character layer renders it.
 */
export const PLAYER_POSTURES = Object.freeze({
  STANDING: 'standing',
  CROUCHED: 'crouched',
  PRONE: 'prone',
  SLIDING: 'sliding',
  ROLLING: 'rolling',
})

/**
 * Third-person shoulder camera constants, preserved from the legacy
 * `updateCamera` function.
 */
export const THIRD_PERSON_CAMERA = Object.freeze({
  // Framing of an over-the-shoulder shooter: the camera looks straight along
  // the aim, so the character stands left of the crosshair and below it.
  SHOULDER_OFFSET: 1,
  PIVOT_HEIGHT: 1.85,
  HEAD_HEIGHT: 1.55,
  DISTANCE: 3.3,
  /** Same three values with the sights up: closer in, over the shoulder. */
  AIM_SHOULDER_OFFSET: 0.75,
  AIM_PIVOT_HEIGHT: 1.85,
  AIM_DISTANCE: 2.2,
  /** Strongest zoom behind the shoulder; scopes go through the eye. */
  AIM_MAX_ZOOM: 2,
  MIN_DISTANCE: 0.6,
  OCCLUSION_MARGIN: 0.35,
  MIN_HEIGHT: 0.35,
  LOOK_AHEAD: 12,
})
