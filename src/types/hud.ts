import type { SkinRarity } from "@/types/shop"

/** The HUD of a run, as the game publishes it: the names are those of the game's `shared/types/hud.ts`, so that the game's snapshot plugs in as it is. */

export interface HudHealth {
  current: number
  max: number
}

/** A carried weapon; a blade has no magazine nor reserve. */
export interface HudWeapon {
  id: string
  name: string
  /** The model of the arm: also the name of its picture. */
  model: string
  rarity: SkinRarity
  magazine?: number
  reserve?: number
  /** The skin worn on it. */
  skin: string
}

export interface HudWeapons {
  activeSlot: number
  /** `null` for an empty slot. */
  items: readonly (HudWeapon | null)[]
}

/** A player of the session, for the list shown under its key. */
export interface HudPlayer {
  seat: number
  name: string | null
  health: HudHealth
  /** Standing, down and waiting for a revive, or out of the run. */
  state: "up" | "down" | "out"
}

/** The mega boss being fought. */
export interface HudBoss {
  name: string
  health: number
  maxHealth: number
  /** From 1 to `stages`. */
  stage: number
  stages: number
  /** Immune while it changes stage. */
  guarded: boolean
}

/** A wave that has just started. */
export interface HudAnnouncement {
  wave: number
  total: number
  /** Mega boss or new tier of this wave, `null` on the others. */
  headline: string | null
  /** Where the player stands among the others for this wave, once known. */
  standing?: string
}

/** Progress of the run with waves. */
export interface HudRun {
  wave: number
  waveCount: number
  score: number
  /** Zombies the whole squad killed. */
  kills: number
  /** Zombies the local player killed. */
  ownKills: number
  /** Enemies of the wave not yet dead. */
  remaining: number
  difficulty: string
  /** Seconds before the next wave, `null` while one is being fought. */
  breakSeconds: number | null
}

/** The boost running: what it multiplies, and what is left of it. */
export interface HudBoost {
  multiplier: number
  seconds: number
}

/** What the player is told they can do, and with which key. */
export interface HudInteract {
  key: string
  label: string
  detail?: string
}

export interface HudSnapshot {
  /** Where the player looks, in degrees, north at zero. */
  heading: number
  /** Absent while the game has no waves nor score. */
  run?: HudRun
  boss?: HudBoss | null
  announcement?: HudAnnouncement | null
  /** Short message about what just happened. */
  notice?: string | null
  vitals: {
    health: HudHealth
    /** Shield points, lost first: the thin steel bar over the health. */
    guard: number
    /** Endurance, drawn as a thin bar under the health. */
    stamina?: HudHealth
  }
  /** Second winds left; and, for one who fell, the seconds before getting back up (`0` for one who is out). */
  winds?: number
  reviveIn?: number | null
  dead?: boolean
  /** The ROY the player holds; `null` while unknown. */
  credits?: number | null
  supplies?: { grenade: number; medkit: number } | null
  weapons: HudWeapons
  /** The players of the session, the local one first; `null` outside a run. */
  players: HudPlayer[] | null
  playersShown: boolean
  crosshair: { spread: number; hit?: boolean }
  interact?: HudInteract | null
  boost?: HudBoost | null
  fps?: number
  /** The place of the map the player stands in. */
  zone?: string
  /** The mini-carte: what it shows from the player and what it marks; absent while the game publishes none. */
  minimap?: HudMap | null
  /** Counts the hits taken in the run, so that each one can flash. */
  hurt?: number
}

/** What the mini-carte marks, and where it stands from the player, in metres: east and south positive, as the world counts them. */
export interface HudBlip {
  x: number
  z: number
  kind: "player" | "enemy" | "objective" | "station" | "boss"
}

export interface HudMap {
  /** What half the width of the map shows from the player, in metres. */
  range: number
  blips: readonly HudBlip[]
}

/** The name of the local player, shown on their card. */
export interface HudPlayerCard {
  name: string
  level: number
  /** Share of the level's experience earned, between 0 and 1. */
  into: number
}

/** The blocks of the HUD the player may move, size, hide or strip of their plate. The crosshair and what is said around it stay at the centre. */
export type HudZone = "minimap" | "wave" | "compass" | "boss" | "boost" | "players" | "vitals" | "supplies" | "weapons" | "zone" | "fps"

/**
 * Where a zone stands once the player touched it. `x` and `y` say how far it stands between the two edges of the scene, from `0`
 * against the start edge to `100` against the end edge (`50`: centred): the share keeps it where it was left on any screen, and its
 * size follows the unit of the interface. Then its plate, or none, and whether it shows.
 */
export interface HudPlaced {
  x: number
  y: number
  /** Against the size the interface gives the zone. */
  scale: number
  bare: boolean
  hidden: boolean
}

export type HudLayout = Readonly<Partial<Record<HudZone, HudPlaced>>>
