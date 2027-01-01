/* What a kill is told apart by, from the game to the server and its quests. */

/** Whether a run is played alone or in a squad: the statistics of a player are kept apart. */
export type PlayMode = "solo" | "multiplayer"

export const PLAY_MODES: readonly PlayMode[] = ["solo", "multiplayer"]

/** The kinds of quarter of the kingdom a kill may fall in. */
export const ZONE_KINDS = ["town", "square", "castle", "cathedral", "market", "military", "industry", "station", "forest"] as const

export type ZoneKind = (typeof ZONE_KINDS)[number]

/** A quarter of a map: its kind, kept by the statistics, and the name the minimap shows. */
export interface Zone {
  kind: ZoneKind
  name: string
}

/** What the game says of a zombie the player killed. */
export interface PlayerKill {
  kind: string
  /** The weapon that made the kill, `''` when none did. */
  weapon: string
  zone: ZoneKind
  critical: boolean
}

/** Kills told apart by what made them and where, as a report carries them. */
export interface KillDetail extends PlayerKill {
  count: number
}
