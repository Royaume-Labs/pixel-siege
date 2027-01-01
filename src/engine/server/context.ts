import type { useProfile } from "@/engine/server/use-profile"
import type { useQuests } from "@/engine/server/use-quests"
import type { useSkins } from "@/engine/server/use-skins"
import type { WardrobeOwnership } from "@/engine/server/use-wardrobe-account"
import type { SavedWardrobe } from "@/engine/server/use-wardrobe"
import type { SaveEntry } from "@/engine/server/saved-games"
import type { useCrates } from "@/engine/server/use-crates"
import type { useBoosts } from "@/engine/server/use-boosts"
import type { useRoyBalance } from "@/engine/server/use-roy-balance"
import type { DiscordProfile, DiscordSession } from "@/engine/server/use-discord-session"
import type { useDevTools } from "@/engine/server/use-dev-tools"
import { createContext, useContext } from "react"

/** What the game's server says of the player, read once for the whole page: the engine and the interface share it. */
export interface ServerState {
  profile: ReturnType<typeof useProfile>
  quests: ReturnType<typeof useQuests>
  skins: ReturnType<typeof useSkins>
  wardrobe: WardrobeOwnership
  /** The look of the soldier, kept in this browser. */
  savedWardrobe: SavedWardrobe
  /** The save this browser lists, the one the player holds: the server keeps one per player. */
  savedGames: readonly SaveEntry[]
  crates: ReturnType<typeof useCrates>
  boosts: ReturnType<typeof useBoosts>
  balance: ReturnType<typeof useRoyBalance>
  session: DiscordSession
  /** The Discord account of the browser, `null` signed out or while unknown. */
  account: DiscordProfile | null
  /** The server closed the game to the players. */
  maintenance: boolean
  dev: ReturnType<typeof useDevTools>
}

export const ServerContext = createContext<ServerState | null>(null)

/** The server's word, as the contract hooks read it. */
export const useServer = () => {
  const value = useContext(ServerContext)
  if (!value) throw new Error("useServer needs a ServerProvider")
  return value
}
