import { STAT_LABELS, TUNE_LEVELS } from "@/data/shop/attachments"
import type { TuneStat, Tunes } from "@/types/loadout"

/** The characteristics the casier shows for a weapon, in the order of the workbench. */
export const SHOWN_STATS: readonly TuneStat[] = ["damage", "accuracy", "magazine", "rate", "reload"]

/** The most a weapon gains at the workbench on a characteristic, as the game holds it; what the attachments add comes over it. */
export const MAX_LEVEL = TUNE_LEVELS

/** What a weapon is as it fights before the workbench, in levels of the workbench, for the weapons the classes hold: the figures the game will give once it takes the page over. */
export const BASE_STATS: Readonly<Record<string, Tunes>> = {
  rifle: { damage: 3, accuracy: 3, magazine: 3, rate: 4, reload: 3 },
  pistol: { damage: 2, accuracy: 3, magazine: 2, rate: 3, reload: 4 },
  smg: { damage: 2, accuracy: 2, magazine: 3, rate: 4, reload: 4 },
  "compact-pistol": { damage: 3, accuracy: 2, magazine: 2, rate: 3, reload: 4 },
  shotgun: { damage: 4, accuracy: 2, magazine: 2, rate: 1, reload: 2 },
  machette: { damage: 3, accuracy: 3, magazine: 0, rate: 4, reload: 0 },
}

/** The name of a characteristic as a line of the interface writes it: capitalised, not shouted. */
export const statLabel = (stat: TuneStat) => {
  const shouted = STAT_LABELS[stat]
  return shouted.charAt(0) + shouted.slice(1).toLocaleLowerCase("fr")
}
