import type { ColourTone } from "@/components/ui/tone"

export type ZombieFamilyId = "base" | "mutation" | "elemental" | "advanced" | "extreme" | "exceptional" | "royal"

export interface ZombieFamily {
  /** What the bestiary calls the kind of the zombie (French). */
  category: string
  rarity: string
  /** The colour the interface draws the family in. */
  tone: ColourTone
}

export interface RosterEntry {
  /** The enemy kind: also the name of its model file and of its portrait sheet. */
  id: string
  name: string
  family: ZombieFamilyId
  /** First wave it may spawn in. Never shown to the player. */
  unlockWave: number
}

/** One blow of a zombie, played by the clip of the same name. */
export interface ZombieAttack {
  clip: string
  /** Length of the blow, in seconds. */
  duration: number
  /** Share of the base damage. */
  damage: number
  /** Metres the victim is thrown back. */
  push: number
  /** Upward speed given to the victim, in metres per second. */
  launch: number
  /** Added to the melee reach, for blows that cover ground. */
  reach: number
}

/** What the bestiary tells of a zombie, all in French. */
export interface ZombieLore {
  description: string
  behaviour: string
  abilities: readonly string[]
  resistances: readonly string[]
  spawn: string
  /** Name and description of each blow, by clip. */
  blows: Readonly<Record<string, readonly [name: string, text: string]>>
}

export interface ZombieSpec {
  /** Base health points. */
  hp: number
  /** Base movement speed, in metres per second. */
  speed: number
  /** Base contact damage. */
  dmg: number
  /** Collision radius, in metres. */
  radius: number
  /** Base score on kill. */
  score: number
  /** Heavy archetype flag: slower between two blows. */
  heavy?: boolean
  lore: ZombieLore
  attacks: readonly ZombieAttack[]
}

/** What the browser remembers of the zombies it met. */
export interface BestiaryRecord {
  /** Zombies met, with how many of each were killed. */
  kills: Record<string, number>
  /** Highest wave a zombie was met in. */
  bestWave: number
}

export interface BestiaryAttack {
  name: string
  description: string
  details: string
}

/** The figure of a sheet that a gauge draws, when it differs from one zombie to the next. */
export type ZombieGauge = "health" | "damage" | "speed" | "rate" | "reach"

export interface ZombieStat {
  label: string
  value: string
  /** `null` when every zombie of the roster has the same figure: nothing to compare. */
  gauge: ZombieGauge | null
  /** The figure against the worst of the roster, between 0 and 1. */
  share: number
}

export interface DiscoveredZombie {
  id: string
  discovered: true
  name: string
  family: ZombieFamilyId
  category: string
  rarity: string
  tone: ColourTone
  /** Sprite sheet of the model turning round, sixteen views side by side. */
  image: string
  kills: number
  description: string
  behaviour: string
  stats: readonly ZombieStat[]
  /** ROY a kill can pay at the end of the wave, between these two. */
  loot: {
    min: number
    max: number
  }
  /** Points of the in-game score a kill gives. */
  score: number
  attacks: readonly BestiaryAttack[]
  abilities: readonly string[]
  weaknesses: readonly string[]
  resistances: readonly string[]
  spawn: string
}

/** A locked entry gives the name, never the look nor the figures. */
export interface LockedZombie {
  id: string
  discovered: false
  name: string
  family: ZombieFamilyId
}

export type BestiaryEntry = DiscoveredZombie | LockedZombie
