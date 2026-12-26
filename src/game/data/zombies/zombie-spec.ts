import type { EnemyDefinition } from '../enemy-definition.ts'

/** One blow of a zombie, played by the clip of the same name. */
export interface ZombieAttack {
  clip: string
  /** Length of the blow, in seconds. */
  duration: number
  /** Moment of the blow that lands, in seconds. */
  hitAt: number
  /** Share of the base damage. */
  damage: number
  /** Metres the victim is thrown back. */
  push: number
  /** Upward speed given to the victim, in metres per second. */
  launch: number
  /** Added to the melee reach, for blows that cover ground. */
  reach: number
  /** How often it is picked, against the other blows. */
  weight: number
  /** Moments it lands, when it lands more than once. */
  hits?: readonly number[]
  /** Window of the blow during which the body rushes forward. */
  dash?: readonly [from: number, to: number]
  /** Zombies it calls instead of hurting. */
  summons?: { kind: string; count: number }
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

export interface ZombieSpec extends EnemyDefinition {
  lore: ZombieLore
  attacks: readonly ZombieAttack[]
  /** Height of the model as exported, in metres. */
  modelHeight: number
  /** Clips of the model, one being picked per body. */
  clips: {
    idle: readonly string[]
    move: readonly { clip: string; speed: number }[]
    death: readonly string[]
    headshot: string
    /** Legless movement, absent when the legs cannot be lost. */
    crawl?: string
    /** Entrance, when the body does not dig its way out of the ground. */
    emerge?: string
    /** Loop held until the first blow, by a boss at rest. */
    dormant?: string
    /** Flinch, `hit_front` unless told otherwise. */
    hit?: string
  }
}

export function blow(
  clip: string,
  duration: number,
  hitAt: number,
  extra: Partial<ZombieAttack> = {},
): ZombieAttack {
  return {
    clip,
    duration,
    hitAt,
    damage: 1,
    push: 0.5,
    launch: 0,
    reach: 0,
    weight: 1,
    ...extra,
  }
}
