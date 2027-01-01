import { TROPHY_TIERS } from "@/shared/constants/trophies"
import { ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import type { Trophy, TrophyTier } from "@/types/statistics"
import type { ColourTone } from "@/components/ui/tone"

/** The bestiary trophies follow the size of the roster: the game's roster gains a zombie, the figures to reach rise with it. */
const MET = ZOMBIE_ROSTER.length
const HALF_MET = Math.ceil(MET / 2)

/** The trophies of the kingdom, tier by tier: what earns each, read out of the figures of the page. */
export const OTHER_TROPHIES: readonly Trophy[] = [
  {
    id: "first-blood",
    name: "Premier sang",
    line: "Mettre bas son premier zombie.",
    icon: "skull",
    tier: "bronze",
    goal: 1,
    unit: "élimination",
    progress: ({ career }) => career.kills,
  },
  {
    id: "centurion",
    name: "Centurion",
    line: "Cent zombies ne se relèvent plus.",
    icon: "skull",
    tier: "bronze",
    goal: 100,
    unit: "éliminations",
    progress: ({ career }) => career.kills,
  },
  {
    id: "millenium",
    name: "Millénaire",
    line: "Mille éliminations à son actif.",
    icon: "sword",
    tier: "silver",
    goal: 1000,
    unit: "éliminations",
    progress: ({ career }) => career.kills,
  },
  {
    id: "legion",
    name: "Légion",
    line: "Dix mille éliminations : une armée à soi seul.",
    icon: "sword",
    tier: "silver",
    goal: 10000,
    unit: "éliminations",
    progress: ({ career }) => career.kills,
  },
  {
    id: "apocalypse",
    name: "Apocalypse",
    line: "Cent mille zombies. Le royaume vous doit tout.",
    icon: "crown",
    tier: "gold",
    goal: 100000,
    unit: "éliminations",
    progress: ({ career }) => career.kills,
  },
  {
    id: "headhunter",
    name: "Chasseur de têtes",
    line: "Mille tirs à la tête.",
    icon: "target",
    tier: "silver",
    goal: 1000,
    unit: "tirs à la tête",
    progress: ({ career }) => career.headshots,
  },
  {
    id: "wave-50",
    name: "Tenir la vague",
    line: "Atteindre la cinquantième vague.",
    icon: "shield",
    tier: "bronze",
    goal: 50,
    unit: "vague atteinte",
    progress: ({ career }) => career.bestWave,
  },
  {
    id: "wave-150",
    name: "Marée haute",
    line: "Atteindre la cent-cinquantième vague.",
    icon: "shield",
    tier: "silver",
    goal: 150,
    unit: "vague atteinte",
    progress: ({ career }) => career.bestWave,
  },
  {
    id: "wave-300",
    name: "Le royaume tient",
    line: "Atteindre la trois-centième vague.",
    icon: "crown",
    tier: "gold",
    goal: 300,
    unit: "vague atteinte",
    progress: ({ career }) => career.bestWave,
  },
  {
    id: "chapter",
    name: "Jusqu'au bout",
    line: "Finir le chapitre une première fois.",
    icon: "trophy",
    tier: "gold",
    goal: 1,
    unit: "chapitre terminé",
    progress: ({ career }) => career.completed,
  },
  {
    id: "naturalist",
    name: "Naturaliste",
    line: "Rencontrer la moitié des zombies du royaume.",
    icon: "search",
    tier: "silver",
    goal: HALF_MET,
    unit: "zombies découverts",
    progress: ({ discovered }) => discovered,
  },
  {
    id: "bestiary",
    name: "Le bestiaire complet",
    line: `Rencontrer chacun des ${MET} zombies du royaume.`,
    icon: "search",
    tier: "gold",
    goal: MET,
    unit: "zombies découverts",
    progress: ({ discovered }) => discovered,
  },
  {
    id: "collector",
    name: "Collectionneur",
    line: "Tenir dix skins d'armes.",
    icon: "star",
    tier: "bronze",
    goal: 10,
    unit: "skins",
    progress: ({ skins }) => skins,
  },
  {
    id: "arsenal",
    name: "Armurerie",
    line: "Tenir trente skins d'armes.",
    icon: "star",
    tier: "silver",
    goal: 30,
    unit: "skins",
    progress: ({ skins }) => skins,
  },
  {
    id: "stylist",
    name: "Styliste",
    line: "Porter dix pièces du vestiaire.",
    icon: "shirt",
    tier: "bronze",
    goal: 10,
    unit: "pièces",
    progress: ({ pieces }) => pieces,
  },
  { id: "veteran", name: "Vétéran", line: "Atteindre le niveau 20.", icon: "chart", tier: "bronze", goal: 20, unit: "niveau", progress: ({ level }) => level },
  {
    id: "fifty-crates",
    name: "Cinquante caisses",
    line: "Ouvrir cinquante caisses, et prendre ce qu'elles donnent.",
    icon: "crate",
    tier: "silver",
    goal: 50,
    unit: "caisses ouvertes",
    progress: ({ career }) => career.cratesOpened,
  },
  {
    id: "sharpshooter",
    name: "Au cordeau",
    line: "Toucher avec un tiers de ses balles.",
    icon: "rifle",
    tier: "bronze",
    goal: 33,
    unit: "% de précision",
    progress: ({ career }) => (career.shotsFired > 0 ? Math.round((100 * career.shotsHit) / career.shotsFired) : 0),
  },
]

/** The platinum: the kingdom's last word, for whoever holds every other trophy. */
export const TROPHIES: readonly Trophy[] = [
  ...OTHER_TROPHIES,
  {
    id: "platinum",
    name: "Platine",
    line: "Tenir tous les autres trophées du royaume.",
    icon: "crown",
    tier: "platinum",
    goal: OTHER_TROPHIES.length,
    unit: "trophées",
    progress: (figures) => OTHER_TROPHIES.filter((trophy) => trophy.progress(figures) >= trophy.goal).length,
  },
]

/** The colour the interface draws a tier in. */
export const TONE_OF_TIER: Readonly<Record<TrophyTier, ColourTone>> = { bronze: "legendary", silver: "info", gold: "roy", platinum: "steel" }

/** The name of a tier: those of the trophies of the weapons of the game, which a player earns by the kills of a weapon. */
const tierName = (id: TrophyTier) => TROPHY_TIERS.find((tier) => tier.id === id)?.name ?? id

export const TIER_LABELS: Readonly<Record<TrophyTier, string>> = {
  bronze: tierName("bronze"),
  silver: tierName("silver"),
  gold: tierName("gold"),
  platinum: tierName("platinum"),
}
