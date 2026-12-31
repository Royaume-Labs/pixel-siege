import type { HudUpdate } from "@/shared/types/hud"
import type { Game } from "@/game/core/game"
import { MAP_SEED } from "@/app/menu-data"
import { NO_RUN } from "@/app/hud-snapshot"
import { EndScreen } from "@/ui/screens/end-screen"

export interface RunEndProps {
  game: Game
  /** The run as the game last published it: absent when the game published none. */
  run: HudUpdate["run"] | undefined
  /** The run was a session's: its own kills are told apart, and it goes back to its lobby. */
  inSession: boolean
  /** Where the player stands among the others, once known. */
  standing: string | undefined
  classOffer: Parameters<typeof EndScreen>[0]["classOffer"]
  onClassOffer: Parameters<typeof EndScreen>[0]["onClassOffer"]
  /** Plays the run again: on foot and alone; a session goes back to its lobby. */
  replay: (inSession: boolean, seed: string) => void
  leave: () => void
}

/** The end of a run, won or lost: its result, and the ways out, to play again or to the home. */
export const RunEnd = ({ game, run, inSession, standing, classOffer, onClassOffer, replay, leave }: RunEndProps) => {
  return (
    <EndScreen
      standing={standing}
      classOffer={classOffer}
      onClassOffer={onClassOffer}
      result={{ ...(run ?? { ...NO_RUN, victory: false }), ownKills: inSession ? run?.ownKills : undefined, time: game.time }}
      onReplay={() => replay(inSession, MAP_SEED)}
      onMenu={() => {
        game.returnToMenu()
        if (inSession) leave()
      }}
    />
  )
}
