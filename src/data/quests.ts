import { QUESTS_BY_ID, QUEST_BANK as BANK } from "@/game/data/quests/bank"
import { questGoal, questPaysRoy, questReward, type QuestTier } from "@/game/data/quests/quests"
import { questLabel } from "@/game/data/quests/wording"
import type { QuestDefinition } from "@/types/quests"

/**
 * The wave the goals of the example quests are counted on. The server counts
 * the goal of a quest on the wave a player reached; the examples stand as
 * drawn for the player of the page, on the wave of their run.
 */
export const EXAMPLE_WAVE = 47

/** What a tier pays at face value: the XP of any of its quests, and the ROY of one that pays ROY. Three of every ten do, by the hash of their id. */
const faceValue = (tier: QuestTier) => {
  const paying = BANK.find((quest) => quest.kind === "kills" && questPaysRoy(quest, tier))
  if (!paying) throw new RangeError(`No quest of the bank pays ROY at the tier "${tier}"`)
  return questReward(paying, tier)
}

export const QUEST_REWARDS = { easy: faceValue("easy"), medium: faceValue("medium"), hard: faceValue("hard") }

/**
 * A quest of the bank as the server hands it: its sentence, its goal and its
 * pay are the game's for the tier it is drawn at.
 */
const daily = (id: string, tier: QuestTier): QuestDefinition => {
  const quest = QUESTS_BY_ID.get(id)
  if (!quest) throw new RangeError(`The bank of the game holds no quest "${id}"`)
  if (!quest.tiers.includes(tier)) throw new RangeError(`The quest "${id}" is never drawn at the tier "${tier}"`)
  const goal = questGoal(quest, tier, EXAMPLE_WAVE)
  const { xp, roy } = questReward(quest, tier)
  return { id, kind: quest.kind, cadence: "daily", tier, label: questLabel(quest, goal), goal, xp, roy }
}

/** Some daily quests of the bank of the game, as examples of each kind: the screen shows what the server counts. */
export const QUEST_BANK: readonly QuestDefinition[] = [
  daily("kills:zombie-runner:smg:town", "easy"),
  daily("kills:zombie-armored:rifle:military", "medium"),
  daily("kills:zombie-frozen:shotgun:forest", "medium"),
  daily("critical:pistol", "medium"),
  daily("critical:sniper:castle", "hard"),
  daily("wave-family:pistol:normal", "hard"),
  daily("wave-family:melee:normal", "hard"),
  daily("wave-tuned:damage:normal", "medium"),
  daily("tune:accuracy:2", "medium"),
  daily("tune:damage:3", "hard"),
  daily("kills:zombie-burning:smg:industry", "easy"),
  daily("kills:zombie-toxic:rocket", "hard"),
]

/**
 * The weekly quest and what it pays are the interface's own: the game opens
 * a weekly quest at a level, but holds no bank nor reward for one.
 */
export const WEEKLY_REWARD = { xp: 5000, roy: 3000 } as const

export const WEEKLY_BANK: readonly QuestDefinition[] = [
  {
    id: "weekly:kills:all",
    kind: "kills",
    cadence: "weekly",
    tier: "hard",
    label: "3 000 éliminations en sept jours",
    goal: 3000,
    xp: WEEKLY_REWARD.xp,
    roy: WEEKLY_REWARD.roy,
  },
]
