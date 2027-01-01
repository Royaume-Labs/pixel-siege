import { useEffect } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { HudUpdate } from "@/shared/types/hud"
import { saveBestScore } from "@/engine/server/use-best-scores"
import { saveChapterProgress } from "@/engine/server/use-chapter-progress"
import { useProgressReport } from "@/engine/server/use-chapter-stats"
import { standingLine } from "@/engine/server/stats"

/**
 * What a run leaves behind it: the best score of the browser on its
 * difficulty, the wave it reached in the chapter; and where the player stands
 * among the others once the run ends, said on the end screen.
 */
export const useRunRecords = (state: GameState, live: HudUpdate | null, difficulty: string) => {
  const score = live?.run?.score
  useEffect(() => {
    if (state === GAME_STATES.END && score) saveBestScore(difficulty, score)
  }, [state, score, difficulty])
  const wave = live?.run?.wave
  const victory = state === GAME_STATES.END && !!live?.run?.victory
  useEffect(() => {
    if (wave) saveChapterProgress(wave, victory)
  }, [wave, victory])
  const stats = useProgressReport(wave, victory)

  return stats && wave ? standingLine(stats, wave, victory) : undefined
}
