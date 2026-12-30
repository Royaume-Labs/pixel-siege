/*
 * The draw of a series of quests: seeded by the player, the day and the
 * rank of the series, so that the same player holds the same quests as long
 * as the series lives, with nothing to store but what is done. A draw never
 * repeats a quest, nor a kind, and turns away from the quests of the last
 * thirty days.
 */

import { QUEST_BANK, QUESTS_BY_ID } from "@/game/data/quests/bank"
import type { Quest, QuestAt, QuestTier } from "@/game/data/quests/quests"
import { hashSeed, SeededRandom } from "@/game/core/rng"

/** Days a quest stays away from the draws of a player. */
export const QUEST_MEMORY_DAYS = 30

export interface DrawInput {
  /** Who draws: the key of the player. */
  player: string
  /** The UTC day of the draw. */
  day: string
  /** 0 for the first series of a day, then one more each time a series is over. */
  series: number
  /** The tiers to draw, one slot each. */
  tiers: readonly QuestTier[]
  /** Whether the player holds what a quest asks for. */
  canOffer: (quest: Quest) => boolean
  /** The ids of the quests drawn to the player in the last `QUEST_MEMORY_DAYS` days. */
  recent: ReadonlySet<string>
}

/**
 * Draws one quest per tier. When the recent quests and the kinds leave
 * nothing to take, the recent ones come back first, then the kinds; a draw
 * never fails while the bank holds a quest of the tier.
 */
export const drawQuests = ({ player, day, series, tiers, canOffer, recent }: DrawInput): QuestAt[] => {
  const random = new SeededRandom(hashSeed(`${player}:${day}:${series}`))
  const offered = QUEST_BANK.filter(canOffer)
  // Nothing the player can be offered: any quest of the bank will do.
  const offeredSet = new Set(offered.length ? offered.map(({ id }) => id) : QUEST_BANK.map(({ id }) => id))
  const drawn: QuestAt[] = []
  const kinds = new Set<string>()
  const taken = new Set<string>()

  for (const tier of tiers) {
    // In one pass: the quests of the tier, by how far they stand from the player's last thirty days and from the kinds drawn.
    const strangersOfOtherKinds: Quest[] = []
    const otherKinds: Quest[] = []
    const strangers: Quest[] = []
    const pool: Quest[] = []

    for (const quest of QUEST_BANK) {
      if (taken.has(quest.id) || (offered.length && !offeredSet.has(quest.id)) || !quest.tiers.includes(tier)) continue

      const stranger = !recent.has(quest.id)
      const otherKind = !kinds.has(quest.kind)

      pool.push(quest)
      if (stranger) strangers.push(quest)
      if (otherKind) otherKinds.push(quest)
      if (stranger && otherKind) strangersOfOtherKinds.push(quest)
    }

    const quest = random.pick(strangersOfOtherKinds.length ? strangersOfOtherKinds : otherKinds.length ? otherKinds : strangers.length ? strangers : pool)!

    drawn.push({ quest, tier })
    kinds.add(quest.kind)
    taken.add(quest.id)
  }

  return drawn
}

/** The quest an id names, `undefined` for one the bank does not hold. */
export const questById = (id: string): Quest | undefined => QUESTS_BY_ID.get(id)
