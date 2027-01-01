import type { SkillFamily } from "@/types/statistics"

/** The kinds of weapon a skill is kept for: the families the attachments are made for, each with the weapon of the classes that feeds it. */
export const SKILL_FAMILIES: readonly SkillFamily[] = [
  { id: "rifle", label: "Fusils d'assaut", weapon: "rifle" },
  { id: "smg", label: "Pistolets mitrailleurs", weapon: "smg" },
  { id: "shotgun", label: "Fusils à pompe", weapon: "shotgun" },
  { id: "handgun", label: "Pistolets", weapon: "pistol" },
  { id: "sniper", label: "Fusils de précision", weapon: "sniper" },
  { id: "machine-gun", label: "Mitrailleuses", weapon: "heavy-machine-gun" },
  { id: "launcher", label: "Lanceurs", weapon: "rocket" },
  { id: "melee", label: "Armes blanches", weapon: "machette" },
]

/** The kills a skill asks for each of its ten levels; a level is reached at its figure. */
export const SKILL_LEVELS: readonly number[] = [0, 500, 1500, 3500, 7000, 12000, 20000, 32000, 50000, 75000]

export interface SkillStanding {
  level: number
  /** The kills that count for the skill. */
  kills: number
  /** The figure of the next level; `null` at the top. */
  next: number | null
  /** How far the skill is from its level to the next, between 0 and 1; whole at the top. */
  share: number
}

/** Where a skill stands for a number of kills. */
export const skillOf = (kills: number): SkillStanding => {
  const level = SKILL_LEVELS.reduce((at, figure, index) => (kills >= figure ? index : at), 0) + 1
  const floor = SKILL_LEVELS[level - 1] ?? 0
  const next = SKILL_LEVELS[level] ?? null
  return {
    level,
    kills,
    next,
    share: next === null ? 1 : (kills - floor) / (next - floor),
  }
}
