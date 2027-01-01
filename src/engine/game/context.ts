import { createContext, useContext, type RefObject } from "react"
import type { GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { HudUpdate } from "@/shared/types/hud"
import type { Settings } from "@/shared/types/settings"
import type { LobbyError } from "@/engine/server/lobby"
import type { SaveEntry } from "@/engine/server/saved-games"
import type { useRunFlow } from "@/engine/game/run-flow"
import type { StartRefusal } from "@/engine/game/start"

export interface GameContextValue {
  /** The canvas the game draws on: the stage of the shell mounts it. */
  canvas: RefObject<HTMLCanvasElement | null>
  game: Game | null
  state: GameState
  /** What the game last published of the run: `null` outside a run, and until the next one shows anything. */
  live: HudUpdate | null
  /** The map of the next run is loading: its first wave waits for it. */
  loading: boolean
  /** The browser cannot render the game. */
  failed: boolean
  /** The last run could not draw its map. */
  mapError: boolean
  /** The save asked for is on the server no more. */
  lostGame: boolean
  /** Why no squad was joined nor hosted, or why it left. */
  lobbyError: LobbyError | null
  /** A start the game refused, counted so that each one is said. */
  refusal: {
    id: number
    kind: StartRefusal
  } | null
  /** Where the player stands among the others for the wave announced, once the server counted it. */
  standing: string | undefined
  /** The settings the game honours: the HUD names the keys they bind, and shows the frames when they ask. */
  settings: Settings
  /** The ways into and out of a run. */
  flow: ReturnType<typeof useRunFlow>
  /** A variant met for the first time, then the next once announced. */
  discovery: string | undefined
  nextDiscovery: () => void
  /** A level passed, then the next once announced. */
  levelUp: number | undefined
  nextLevelUp: () => void
  /** The save the player holds on the server, which a new run gave way to; said once. */
  heldSave: SaveEntry | null
  acknowledgeHeld: () => void
}

export const GameContext = createContext<GameContextValue | null>(null)

/** The game of the page and its run, as the shell shows them. */
export const useGame = () => {
  const value = useContext(GameContext)
  if (!value) throw new Error("useGame needs a GameProvider")
  return value
}
