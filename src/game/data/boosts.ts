/*
 * The XP boosts of the shop, sold for ROY. A boost doubles the XP of the waves
 * and of the kills while it runs, in real time from the moment the server
 * starts it; one runs at a time, the others wait in the stock of the player.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"

export type BoostId = "xp-30" | "xp-60" | "xp-180"

export interface BoostDefinition {
  id: BoostId
  /** Display name (French). */
  name: string
  /** How long the boost runs once started. */
  minutes: 30 | 60 | 180
  /** Price in ROY. */
  price: number
  /** What the XP of a wave and of a kill is worth while the boost runs. */
  multiplier: 2
}

export const BOOSTS: Readonly<Record<BoostId, BoostDefinition>> = deepFreeze({
  "xp-30": { id: "xp-30", name: "BOOST XP 30 MIN", minutes: 30, price: 200, multiplier: 2 },
  "xp-60": { id: "xp-60", name: "BOOST XP 1 H", minutes: 60, price: 350, multiplier: 2 },
  "xp-180": { id: "xp-180", name: "BOOST XP 3 H", minutes: 180, price: 900, multiplier: 2 },
})

/** The boost an id names, `undefined` for any other name. */
export const boostOf = (id: string): BoostDefinition | undefined => (Object.hasOwn(BOOSTS, id) ? BOOSTS[id as BoostId] : undefined)
