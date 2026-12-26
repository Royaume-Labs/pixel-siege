/** What the bestiary shows of a zombie, ready to be drawn. */
export interface BestiaryAttack {
  name: string
  description: string
  details: string
}

export interface DiscoveredZombie {
  id: string
  discovered: true
  name: string
  category: string
  rarity: string
  /** Colour of the rarity. */
  color: string
  /** Sprite sheet of the model turning round. */
  image: string
  kills: number
  description: string
  behaviour: string
  stats: readonly (readonly [label: string, value: string])[]
  attacks: readonly BestiaryAttack[]
  abilities: readonly string[]
  weaknesses: readonly string[]
  resistances: readonly string[]
  spawn: string
}

/** A locked card gives the name, never the look nor the figures. */
export interface LockedZombie {
  id: string
  discovered: false
  name: string
}

export type BestiaryEntry = DiscoveredZombie | LockedZombie
