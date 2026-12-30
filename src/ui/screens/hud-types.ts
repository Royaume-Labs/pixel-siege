// What the UI reads from the game. The part the game publishes lives in
// `shared/`, since the game side cannot import from `ui/`.
import type { HudAnnouncement, HudBoss, HudUpdate, HudWeapons, HudWholeMap, MapPosition, MapRect } from "@/shared/types/hud"

export type * from "@/shared/types/hud"

export interface HudVitals {
  /** Shield points joined to the health bar. */
  guard?: number
  health: HudUpdate["health"]
  /** Endurance joined to the health bar, `undefined` where the game tells none. */
  stamina?: HudUpdate["stamina"]
}

/** The quarter the player stands in. */
export interface HudZone {
  kind: "town" | "square" | "castle" | "cathedral" | "market" | "military" | "industry" | "station" | "forest"
  name: string
}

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
  /** Seconds before the next wave, `null` while one is being fought. */
  breakSeconds: number | null
  difficulty: string
  seed: string
}

export interface HudMinimap {
  walls: MapRect[]
  chests: {
    x: number
    y: number
    content: "weapon" | "supply"
  }[]
  enemies: {
    x: number
    y: number
    type: string
  }[]
}

export interface HudSnapshot {
  heading: number
  /** Absent while the game has no waves nor score. */
  run?: HudRun
  boss?: HudBoss | null
  /** `standing` compares the player with the others, once known. */
  announcement?: (HudAnnouncement & { standing?: string }) | null
  vitals: HudVitals
  credits?: number | null
  supplies?: HudUpdate["supplies"]
  station?: HudUpdate["station"]
  scope?: "sniper" | "svd" | "crossbow" | null
  life?: HudUpdate["life"]
  /** Picking up leaves a carried weapon behind. */
  swaps?: boolean
  /** Hits taken in the run. */
  hurt?: number
  zone?: HudZone
  weapons: HudWeapons
  /** The players of the session, the local one first; `null` outside a run. */
  players: HudUpdate["players"]
  /** The key of the list of the players is held. */
  playersShown: boolean
  minimap: HudMinimap
  wholeMap?: HudWholeMap | null
  crosshair: { spread: number }
  position?: MapPosition
  dead?: boolean
  pickup?: string | null
  notice?: string | null
  chestInReach?: boolean
}
