/*
 * A quest of a day, as numbers: its tiers, what each pays and asks, and the
 * share of a wave's kills a player gives to what a quest names. The bank
 * (`bank.ts`) fills the models with the catalogues of the game, the server
 * draws from it (`core/quest-draw.ts`) and counts the progress alone.
 */

import type { DifficultyId } from "@/game/data/difficulties"
import type { TuneStat } from "@/game/data/stations"
import { zombiesInWave } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import type { QuestKind, QuestTier } from "@/shared/types/quests"
import type { ZoneKind } from "@/shared/types/telemetry"

export { QUEST_TIERS, type QuestKind, type QuestTier } from "@/shared/types/quests"

/** Families of weapons, as the quests name them: the type of a weapon, in English. */
export type WeaponFamily = "pistol" | "smg" | "shotgun" | "rifle" | "sniper" | "heavy" | "launcher" | "melee"

/** The waves a tier asks for, for a quest of waves: one, two, three. */
const WAVES_BY_TIER: Readonly<Record<QuestTier, number>> = { easy: 1, medium: 2, hard: 3 }

/** What a tier pays, as the plan sets it. */
const PAY: Readonly<
  Record<
    QuestTier,
    {
      xp: number
      roy: number
    }
  >
> = {
  easy: { xp: 150, roy: 100 },
  medium: { xp: 400, roy: 250 },
  hard: { xp: 800, roy: 500 },
}

/**
 * Share of a wave's kills a player gives to a condition when they go for
 * it: the goal of a quest is a number of waves times these.
 */
export const QUEST_SHARES = {
  /** The base zombie is most of every wave. */
  baseKind: 0.7,
  /** A variant: a few of every wave once it spawns. */
  variantKind: 0.15,
  /** The weapon named, among the two a player holds. */
  weapon: 0.75,
  /** A quarter of the kingdom: the player roams. */
  zone: 0.5,
  /** The kills under a critical blow. */
  critical: 0.15,
  /** The family named, among the weapons a player holds. */
  family: 0.8,
} as const

/** A goal in kills is rounded to this many, and never under it. */
const GOAL_STEP = 5
/** ROY of a tune-level quest, whatever its level: a level of workbench spends ROY at the station, so it pays the price of a medium quest. */
const TUNE_ROY = PAY.medium.roy
/** The level of workbench a tune-level quest is drawn at, by its level. */
const TUNE_TIERS: Readonly<Record<number, QuestTier>> = { 1: "easy", 2: "medium", 3: "hard", 4: "hard" }

export interface Quest {
  /** Stable identifier, English, built from what it names. */
  readonly id: string
  readonly kind: QuestKind
  /** The tiers it may be drawn at. */
  readonly tiers: readonly QuestTier[]
  /** The zombie it counts, when it names one. */
  readonly zombie?: string
  /** The weapon it counts, when it names one. */
  readonly weapon?: string
  /** The family of weapons it counts, when it names one. */
  readonly family?: WeaponFamily
  /** The quarter it counts, when it names one. */
  readonly zone?: ZoneKind
  /** The difficulty it is played at, when it names one. */
  readonly difficulty?: DifficultyId
  /** The characteristic of workbench, when it names one. */
  readonly stat?: TuneStat
  /** The level of workbench to reach, for a tune-level quest. */
  readonly level?: number
  /** The share of a wave's kills that feeds it. */
  readonly share: number
}

export interface QuestAt {
  quest: Quest
  tier: QuestTier
}

/** The tier a quest of a given level of workbench is drawn at. */
export const tuneTier = (level: number): QuestTier => TUNE_TIERS[level] ?? "hard"

/** About this share of the quests pay ROY; the rest give XP alone. */
export const ROY_QUEST_SHARE = 0.3

/** FNV-1a, as `core/rng.ts` hashes a seed: the data layer cannot import the core, and the rule needs a spread of the ids. */
const hashOf = (value: string): number => {
  let hash = 2166136261

  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619)

  return hash >>> 0
}

/**
 * Whether a quest at a tier pays ROY: three of every ten by the hash of its
 * id and tier, whatever the tier and the kind, so that a third of the bank
 * pays and no tier pays alone. Never random: the same quest pays always.
 */
export const questPaysRoy = (quest: Pick<Quest, "id">, tier: QuestTier): boolean => hashOf(`${quest.id}:${tier}`) % 10 < Math.round(ROY_QUEST_SHARE * 10)

/** The ROY a quest pays at a tier, at face value: 0 for a quest that gives XP alone. A critical kill pays double, as the plan says of a shot to the head. */
export const questRoy = (quest: Pick<Quest, "id" | "kind">, tier: QuestTier): number => {
  if (!questPaysRoy(quest, tier)) return 0

  return quest.kind === "tune-level" ? TUNE_ROY : PAY[tier].roy * (quest.kind === "critical-kills" ? 2 : 1)
}

/**
 * The goal of a quest at a tier, counted on a wave of `wave` zombies: the
 * waves of the tier for a quest of waves, the level for a tune, kills for
 * the rest.
 */
export const questGoal = (quest: Quest, tier: QuestTier, wave: number): number => {
  if (quest.kind === "tune-level") return quest.level ?? 1
  // A wave of the gilded body carries one only: its goal is a number of waves, not a share of one.
  if (quest.kind === "wave-family" || quest.kind === "wave-tuned" || quest.zombie === GOLD_ZOMBIE_KIND) return WAVES_BY_TIER[tier]

  return Math.max(GOAL_STEP, Math.round((WAVES_BY_TIER[tier] * zombiesInWave(wave) * quest.share) / GOAL_STEP) * GOAL_STEP)
}

/** What a quest pays at a tier. */
export const questReward = (
  quest: Quest,
  tier: QuestTier,
): {
  xp: number
  roy: number
} => ({ xp: PAY[tier].xp, roy: questRoy(quest, tier) })
