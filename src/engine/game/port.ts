import type { EnginePort } from "@/engine/port"
import { threePort } from "@/engine/three/port"
import type { Game } from "@/game/core/game"
import type { useCrates } from "@/engine/server/use-crates"

/** What the page lends the port: the game, the ways into and out of a run, and the purchase of a crate. */
export interface GamePortParts {
  game: Game | null
  startRun: (difficulty: string, mode: string) => void
  resumeRun: (id: string) => void
  abandonRun: () => void
  crates: ReturnType<typeof useCrates>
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
  abandonRun: () => current().abandonRun(),
  // The crate paid for may be bought again once the room of its opening is gone.
  crateRoom: async (canvas, crate, signal) => {
    const room = await threePort.crateRoom?.(canvas, crate, signal)
    if (!room) throw new Error("The game draws no room")

    return {
      ...room,
      dispose: () => {
        room.dispose()
        current().crates.release()
      },
    }
  },
})
