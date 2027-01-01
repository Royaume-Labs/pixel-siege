import type { EnginePort } from "@/engine/port"
import { threePort } from "@/engine/three/port"
import type { Game } from "@/game/core/game"

/** What the page lends the port: the game, and the ways into a run. */
export interface GamePortParts {
  game: Game | null
  startRun: (difficulty: string, mode: string) => void
  resumeRun: (id: string) => void
}

/**
 * The port the interface is given: the previews and the room of an opening
 * are the Three.js ones of `engine/three/`; the sounds and the runs are the
 * game's. Read at each call, so the port is made once.
 */
export const gamePort = (current: () => GamePortParts): EnginePort => ({
  ...threePort,
  playSound: (id) => current().game?.playInterfaceSound(id),
  startRun: (difficulty, mode) => current().startRun(difficulty, mode),
  resumeRun: (id) => current().resumeRun(id),
})
