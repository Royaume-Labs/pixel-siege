import { ZOMBIES as SHEETS } from "@/game/data/zombies/index"
import type { ZombieSpec } from "@/types/bestiary"

/**
 * The sheets of the game, keyed by enemy kind, which is also the name of the
 * model file and of the portrait sheet: every variant of the survival, the
 * king and his tiger. The game keeps them once, under `src/game/data/zombies/`.
 */
export const ZOMBIES: Readonly<Record<string, ZombieSpec>> = SHEETS
