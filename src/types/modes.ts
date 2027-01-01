export type ModeId = "kingdom" | "rapid" | "duel"

export type PlayWith = "solo" | "multiplayer"

/** A map a mode is played on, as the owner describes it; `id` names its files under `/assets/maps/`. */
export interface GameMap {
  id: string
  name: string
  /** The ground the player walks on. */
  playable: string
  theme: string
  environment: readonly string[]
}

export interface GameMode {
  id: ModeId
  name: string
  /** One line, under the name. */
  line: string
  /** What the mode is, a sentence. */
  text: string
  /** The waves to hold; `null` when players fight players. */
  waves: number | null
  maps: readonly GameMap[]
  /** The map is drawn at random when the party starts. */
  drawn: boolean
  /** Whether the mode can be started alone. */
  solo: boolean
  multiplayer: boolean
  players: string
}
