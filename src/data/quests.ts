import type { QuestDefinition } from "@/types/quests"

const DAY = 86_400_000
const WEEK = 7 * DAY

export const QUEST_REWARDS = {
  easy: { xp: 150, roy: 100 },
  medium: { xp: 400, roy: 250 },
  hard: { xp: 800, roy: 500 },
} as const
export const WEEKLY_REWARD = { xp: 5000, roy: 3000 } as const

const daily = (id: string, tier: QuestDefinition["tier"], kind: QuestDefinition["kind"], label: string, goal: number, roy = true): QuestDefinition => ({
  id,
  kind,
  cadence: "daily",
  tier,
  label,
  goal,
  xp: QUEST_REWARDS[tier].xp,
  roy: roy ? QUEST_REWARDS[tier].roy : 0,
})

export const QUEST_BANK: readonly QuestDefinition[] = [
  daily("kills:zombie-runner:smg:town", "easy", "kills", "Éliminer 25 fois le Zombie rapide avec une mitraillette en centre-ville", 25),
  daily("kills:zombie-armored:rifle:military", "medium", "kills", "60 éliminations de Zombies blindés avec un fusil d'assaut dans le lieu militaire", 60),
  daily("kills:zombie-frozen:shotgun:forest", "medium", "kills", "45 éliminations de Zombies givrés avec un fusil à pompe en forêt", 45),
  daily("critical:pistol", "medium", "critical-kills", "40 tirs à la tête avec un pistolet", 40),
  daily("critical:sniper:castle", "hard", "critical-kills", "30 éliminations critiques avec un fusil de précision au château", 30),
  daily("wave:pistol", "hard", "wave-family", "Nettoyer une vague avec 80 % de ses éliminations au pistolet", 1),
  daily("wave:melee", "hard", "wave-family", "Nettoyer une vague avec 80 % de ses éliminations au corps à corps", 1),
  daily("wave:tuned:damage:2", "medium", "wave-tuned", "Terminer une vague avec une arme dont les dégâts sont au niveau 2", 1),
  daily("tune:accuracy:2", "medium", "tune-level", "Monter la précision d'une arme de deux niveaux", 2),
  daily("tune:damage:3", "hard", "tune-level", "Monter les dégâts d'une arme de trois niveaux", 3),
  daily("kills:zombie-burning:mp5:industry", "easy", "kills", "30 éliminations de Zombies ardents dans la zone industrielle", 30, false),
  daily("kills:zombie-toxic:launcher", "hard", "kills", "20 éliminations de Zombies toxiques avec un lanceur", 20),
]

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

export { DAY, WEEK }
