/*
 * The second chance: the rule of the game, kept once under
 * `src/game/data/pricing.ts` and `src/game/run/second-chance.ts`. The price
 * is the game's own: a browser never decides it.
 */
import { secondChancePrice as priced } from "@/game/data/pricing"

/** Seconds a player down has to make up their mind, once in a run: the rule of the game's second chance. */
export const CHANCE_SECONDS = 20

/** What a second wind costs on a wave, in ROY: the game's rule, a hundred and ten on the first wave. */
export const secondChancePrice = (wave: number): number => priced(wave)
