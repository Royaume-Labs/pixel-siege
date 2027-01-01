import type { Difficulty, DifficultyId } from "@/types/releases"

export const DIFFICULTIES: Readonly<Record<DifficultyId, Difficulty>> = {
  easy: {
    id: "easy",
    label: "Facile",
    brief: "Reconnaissance. Ennemis fragiles, butin généreux.",
    level: 0,
    scoreMul: 0.7,
    start: ["MP5", "GLOCK 17"],
  },
  normal: {
    id: "normal",
    label: "Normal",
    brief: "L'opération telle qu'elle a été planifiée.",
    level: 0,
    scoreMul: 1,
    start: ["MP5", "GLOCK 17"],
  },
  hard: {
    id: "hard",
    label: "Difficile",
    brief: "Résistance renforcée. Les réserves se font rares.",
    level: 10,
    scoreMul: 1.5,
    start: ["M4A1", "GLOCK 17"],
  },
  nightmare: {
    id: "nightmare",
    label: "Cauchemar",
    brief: "Aucune marge d'erreur. Bonne chance.",
    level: 20,
    scoreMul: 2.2,
    start: ["M4A1", "DESERT EAGLE"],
  },
}

export const DIFFICULTY_LIST: readonly Difficulty[] = Object.values(DIFFICULTIES)
