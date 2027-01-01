import type { BoardMetric, BoardPeriod, BoardRow, ChapterStats } from "@/types/statistics"
import { createRandom, hash } from "@/lib/random"

/** What the boards rank the players by. */
export const BOARDS: Readonly<
  Record<
    BoardMetric,
    {
      label: string
      unit: string
    }
  >
> = {
  wave: { label: "Vague la plus lointaine", unit: "vague" },
  kills: { label: "Zombies éliminés", unit: "éliminations" },
  score: { label: "Meilleur score", unit: "points" },
}

export const BOARD_ORDER: readonly BoardMetric[] = ["wave", "kills", "score"]

/** What the boards count over. */
export const PERIODS: readonly {
  id: BoardPeriod
  label: string
}[] = [
  { id: "all", label: "Tout temps" },
  { id: "season", label: "Saison" },
  { id: "week", label: "Semaine" },
]

/** The players the boards show around the player of the page, as the server lists them. */
export const RIVALS: readonly string[] = [
  "NovaKid",
  "PixelShade",
  "LaMitraille",
  "Chasseur de vague",
  "CptBudget",
  "Météore",
  "Zombie hunter 31",
  "Kamikaze Dulcinée",
  "LeVieuxRoy",
  "Tir à la tête",
  "PetiteWaffe",
  "Brouillard",
  "RexRoyal",
  "SansPeur",
  "L'Éborgné",
  "VodkaMitraille",
  "Dame de fer",
  "TêteDure",
  "Roy en poche",
  "Bis repetita",
]

/** How far a board runs: the figures of its first and last rows, by metric; the season and the week count for a share of it. */
const RANGE: Readonly<
  Record<
    BoardMetric,
    {
      top: number
      floor: number
      share: number
    }
  >
> = {
  wave: { top: 480, floor: 90, share: 0.3 },
  kills: { top: 260000, floor: 9000, share: 0.22 },
  score: { top: 2480000, floor: 80000, share: 0.2 },
}

/** The board of a metric over a period, the player of the page among rivals drawn once and for all: rank one is the highest figure. */
export const boardOf = (
  metric: BoardMetric,
  period: BoardPeriod,
  me: {
    name: string
    level: number
    value: number
  },
): readonly BoardRow[] => {
  const { top, floor, share } = RANGE[metric]
  const draw = createRandom(hash(`${metric}:${period}`))
  const factor = period === "all" ? 1 : share
  const rows: BoardRow[] = RIVALS.map((name, at) => {
    // Figures fall from the top to the floor with a few stands: no two players share a rank by accident.
    const fall = Math.pow(at / (RIVALS.length - 1), 0.85) * (0.75 + draw.next() * 0.5)
    return {
      rank: 0,
      name,
      level: draw.integer(12, 60),
      value: Math.round((top - fall * (top - floor)) * factor),
      me: false,
    }
  })
  rows.push({ rank: 0, name: me.name, level: me.level, value: Math.round(me.value * factor), me: true })
  return rows.sort((one, other) => other.value - one.value || one.name.localeCompare(other.name, "fr")).map((row, at) => ({ ...row, rank: at + 1 }))
}

/** How far the players got in the kingdom, as the server tells it: the figures the game will give once it takes the page over. Most stop in the first waves, a few hundred go far. */
export const CHAPTER: ChapterStats = (() => {
  const draw = createRandom(hash("chapter:royaume"))
  const players = 48260
  const weights = Array.from({ length: 500 }, (_, at) => Math.pow(at + 1, -1.6) * (0.9 + draw.next() * 0.2))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const counts = weights.map((weight) => Math.round((players * weight) / total))
  // What rounding left out goes to the first wave, so every player is counted.
  counts[0] = Math.max(0, (counts[0] ?? 0) + players - counts.reduce((sum, count) => sum + count, 0))
  const waves = counts.map((count, at) => [at + 1, count] as [number, number])
  // Those who finished are those whose best is the last wave.
  return {
    players,
    completed: counts.at(-1) ?? 0,
    waves,
  }
})()
