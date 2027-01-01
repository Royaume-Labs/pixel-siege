import { DIFFICULTIES as GAME_DIFFICULTIES, type DifficultyId } from "@/game/data/difficulties"
import { LEVEL_UNLOCKS } from "@/game/data/progression"
import { weaponOf } from "@/game/data/weapons"
import type { Difficulty } from "@/types/releases"

/** The name of a difficulty as a line of the interface writes it: capitalised, not shouted. */
const sentence = (shouted: string) => shouted.charAt(0) + shouted.slice(1).toLocaleLowerCase("fr")

/** What each difficulty says of itself: the game counts what a difficulty changes, it does not describe it. */
const BRIEF: Readonly<Record<DifficultyId, string>> = {
  easy: "Reconnaissance. Ennemis fragiles, butin généreux.",
  normal: "L'opération telle qu'elle a été planifiée.",
  hard: "Résistance renforcée. Les réserves se font rares.",
  nightmare: "Aucune marge d'erreur. Bonne chance.",
}

/** The level that opens a difficulty: that of the row of the unlock table which opens it. */
const levelOf = (id: DifficultyId): number => LEVEL_UNLOCKS.find(({ difficulties }) => difficulties.includes(id))?.level ?? 0

const difficulty = (id: DifficultyId): Difficulty => {
  const { label, scoreMul, start } = GAME_DIFFICULTIES[id]
  return {
    id,
    label: sentence(label),
    brief: BRIEF[id],
    level: levelOf(id),
    scoreMul,
    // A weapon of the kingdom is shown under the name of its model.
    start: start.map((weapon) => weaponOf(weapon)?.name ?? weapon),
  }
}

/** The difficulties, from the easiest to the hardest: what each changes is the game's, its arms named as the kingdom shows them. */
export const DIFFICULTIES: Readonly<Record<DifficultyId, Difficulty>> = {
  easy: difficulty("easy"),
  normal: difficulty("normal"),
  hard: difficulty("hard"),
  nightmare: difficulty("nightmare"),
}

export const DIFFICULTY_LIST: readonly Difficulty[] = Object.values(DIFFICULTIES)
