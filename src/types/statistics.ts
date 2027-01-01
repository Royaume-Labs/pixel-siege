import type { IconName } from "@/components/icons/pixel-icon"

/** What the player did since they came to the kingdom, as the server keeps it. */
export interface Career {
  /** Zombies put down, all runs together. */
  kills: number
  headshots: number
  deaths: number
  /** Runs started, and chapters finished. */
  runs: number
  completed: number
  bestWave: number
  bestScore: number
  /** Minutes played. */
  minutes: number
  royEarned: number
  cratesOpened: number
  shotsFired: number
  shotsHit: number
  grenades: number
  /** Metres walked. */
  metres: number
  /** Kills by the kind of weapon that made them; the families of the attachments. */
  byFamily: Readonly<Record<string, number>>
  /** Kills by the weapon of the game that made them. */
  byWeapon: Readonly<Record<string, number>>
}

/** What the trophies and the skills are read from: the career, and what the player holds today. */
export interface Figures {
  career: Career
  level: number
  prestige: number
  discovered: number
  skins: number
  pieces: number
}

export type TrophyTier = "bronze" | "silver" | "gold" | "platinum"

export interface Trophy {
  id: string
  name: string
  line: string
  icon: IconName
  tier: TrophyTier
  /** What earns it, as a figure to reach. */
  goal: number
  /** Where the player stands towards it, out of the figures of the page. */
  progress: (figures: Figures) => number
  /** The unit the figure is read in, for the line under the name. */
  unit: string
}

export interface SkillFamily {
  id: string
  label: string
  /** The weapon of the class whose kills feed the skill, for its picture. */
  weapon: string
}

export type BoardMetric = "wave" | "kills" | "score"
export type BoardPeriod = "all" | "season" | "week"

export interface BoardRow {
  rank: number
  name: string
  level: number
  value: number
  /** The row of the player of the page. */
  me: boolean
}

/** How far the players got in the chapter, as the game's server tells it. */
export interface ChapterStats {
  players: number
  completed: number
  /** Players by the best wave they reached: `[wave, players]`. */
  waves: readonly (readonly [number, number])[]
}
