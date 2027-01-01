import { GAME_STATES, type GameState } from "@/game/core/constants"
import { DEFAULT_MODE, type GameMode } from "@/game/world/maps"
import type { DiscordSession } from "@/engine/server/use-discord-session"
import type { SaveEntry } from "@/engine/server/saved-games"

/** Why the game starts no run: the server closed it, lets this browser play only once signed in, or answers nothing. */
export type StartRefusal = "maintenance" | "signed-out" | "offline"

/** The modes the game plays, by the id the interface knows them under: the kingdom alone. The others have no map in the game, and start nothing. */
const PLAYED: Readonly<Record<string, GameMode>> = { kingdom: DEFAULT_MODE }

/** Whether the game holds the mode: the interface may list others, they are its own. */
export const isPlayed = (mode: string): boolean => Object.hasOwn(PLAYED, mode)

/** Why a run would not start, or `null` when it may. While the server says who the browser is, nothing is refused. */
export const startRefusal = (maintenance: boolean, session: DiscordSession): StartRefusal | null => {
  if (maintenance) return "maintenance"
  if (session === "signed-out") return "signed-out"
  if (session === "offline") return "offline"

  return null
}

/** The save a run asked for gives way to, when the game holds none: the player confirmed losing it. A run under way gives its own way by being left. */
export const saveGivenWay = (state: GameState | null, held: readonly SaveEntry[]): SaveEntry | null => (state === GAME_STATES.MENU ? (held[0] ?? null) : null)
