/*
 * The king's wave: the last fight of a run. The zombified king sleeps on his
 * throne in the court of the castle, his tiger beside him, and the run is won
 * once he has fallen.
 */
import { WAVES } from "@/game/data/waves"
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** A place on the ground, from the throne. */
type From = Readonly<{
  x: number
  z: number
}>

export const BOSS = deepFreeze({
  king: "zombie-king",
  tiger: "zombie-tiger",
  /** A player this close wakes them. */
  wakeDistance: 26,
  /** The king rises first, the tiger this long after. */
  tigerDelay: 3,
  /** One entry per third of the health bar, from full to empty. */
  stages: [
    { damageTaken: 1, speed: 1, damage: 1, blows: 3 },
    { damageTaken: 0.6, speed: 1.15, damage: 1.2, blows: 5 },
    { damageTaken: 0.35, speed: 1.3, damage: 1.45, blows: 6 },
  ],
  /** Zombies he called alive at once. */
  maxSummoned: 24,
  /** Share of his health which, lost, brings the king to his knees. */
  kneelShare: 0.12,
  /** Extra health of the king and his tiger per player past the first. */
  healthPerExtraPlayer: 0.5,
  /** Seconds the death of the king is watched before the victory. */
  victoryDelay: 9,
})

/** The wave of the king is the last one of a run. */
export const isKingWave = (wave: number): boolean => wave >= WAVES.total

/**
 * The bosses of the king's wave, in the order they come up and where each is
 * set from the throne of the map: the king on it, his tiger where the models
 * were posed.
 */
export const BOSS_SEATS: readonly (readonly [kind: string, from: From])[] = deepFreeze([
  [BOSS.king, { x: 0, z: 0 }],
  [BOSS.tiger, { x: -2.625, z: 0.625 }],
])

/** The kinds of the king's wave, in spawn order. */
export const KING_WAVE: readonly string[] = Object.freeze(BOSS_SEATS.map(([kind]) => kind))

const BOSSES: ReadonlySet<string> = new Set(KING_WAVE)

/** Whether `kind` is one of the bosses of the king's wave. */
export const isBoss = (kind: string): boolean => BOSSES.has(kind)
