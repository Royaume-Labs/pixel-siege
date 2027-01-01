/**
 * Maximum frame delta accepted by the game loop, in seconds.
 */
export const MAX_DELTA_TIME = 0.05

/** Frame delta used when a frame timestamp does not advance. */
export const DEFAULT_DELTA_TIME = 0.016

/**
 * Game state identifiers handled by the orchestrator.
 */
export const GAME_STATES = Object.freeze({ MENU: "menu", PLAYING: "playing", PAUSED: "paused", MODS: "mods", END: "end", SHOP: "shop" })

export type GameState = (typeof GAME_STATES)[keyof typeof GAME_STATES]

/** The states in which a menu covers the run: alone the run waits, in a session it goes on behind. */
export const MENU_STATES: readonly GameState[] = Object.freeze([GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP])

/**
 * Event names emitted by the core infrastructure.
 */
export const CORE_EVENTS = Object.freeze({
  GAME_STATE_CHANGED: "game-state-changed",
  /** Read-only HUD snapshot of the run, about ten times a second. */
  HUD_UPDATED: "hud-updated",
  /** `{ weaponId }`: the local player killed with that weapon. */
  WEAPON_KILL: "weapon-kill",
  /** `{ kind }`: the zombie the local player killed, of that kind. */
  PLAYER_KILL: "player-kill",
  /** A zombie has come into the run: `{ kind, wave }`. */
  ZOMBIE_SEEN: "zombie-seen",
  ZOMBIE_KILLED: "zombie-killed",
  /** The run is over, `{ victory }`: won by the fall of the king, or lost. A run is counted from here, and nowhere else. */
  RUN_ENDED: "run-ended",
  /** The player asked to type a chat line. */
  CHAT_REQUESTED: "chat-requested",
  VOICE_TOGGLE_REQUESTED: "voice-toggle-requested",
  /** The mute key was pressed; the interface owns the setting. */
  MUTE_TOGGLED: "mute-toggled",
})

/** Seconds between two HUD snapshots. */
export const HUD_INTERVAL = 0.1

/** Seconds a dead player waits before coming back at the spawn. */
export const RESPAWN_SECONDS = 4

/** Body and movement of the player. */
export const PLAYER_CONSTANTS = Object.freeze({
  MAX_HP: 100,
  RADIUS: 0.4,
  HEIGHT: 1.78,
  EYE_HEIGHT: 1.64,
  BASE_SPEED: 6.4,
  GRAVITY: 25,
  JUMP_VELOCITY: 8.6,
  SUPPORT_TOLERANCE: 0.06,
  WALK_PHASE_RATE: 1.7,
  IDLE_BOB_RATE: 1.5,
  WALK_PHASE_DECAY: 6,
})

/** Camera views of the player. */
export const PLAYER_VIEWS = Object.freeze({ FIRST_PERSON: "first-person", THIRD_PERSON: "third-person" })

/** Perspective of the game camera. */
export const CAMERA_DEFAULTS = Object.freeze({ fov: 78, aspect: 1, near: 0.06, far: 500 })

/** Postures of the player, drawn by the character layer. */
export const PLAYER_POSTURES = Object.freeze({ STANDING: "standing", CROUCHED: "crouched", PRONE: "prone", SLIDING: "sliding", ROLLING: "rolling" })

/** Third-person shoulder camera. */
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
