import { BOOSTS as GAME_BOOSTS } from "@/game/data/boosts"
import type { BoostDefinition, BoostId } from "@/types/profile"

/** What a boost is called for short, on a chip of the interface: the game holds its name alone. */
const SHORT: Readonly<Record<BoostId, string>> = { "xp-30": "30 min", "xp-60": "1 h", "xp-180": "3 h" }

const boost = (id: BoostId): BoostDefinition => ({ ...GAME_BOOSTS[id], short: SHORT[id] })

/** The XP boosts of the shop, sold for ROY: what the game holds of each, and the short name the interface gives it. */
export const BOOSTS: Readonly<Record<BoostId, BoostDefinition>> = { "xp-30": boost("xp-30"), "xp-60": boost("xp-60"), "xp-180": boost("xp-180") }

export const BOOST_LIST: readonly BoostDefinition[] = Object.values(BOOSTS)
