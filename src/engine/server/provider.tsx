import { type ReactNode } from "react"
import { ServerContext, type ServerState } from "@/engine/server/context"
import { useProfile } from "@/engine/server/use-profile"
import { useQuests } from "@/engine/server/use-quests"
import { useSkins } from "@/engine/server/use-skins"
import { useWardrobeAccount } from "@/engine/server/use-wardrobe-account"
import { useWardrobe } from "@/engine/server/use-wardrobe"
import { useSavedGames } from "@/engine/server/saved-games"
import { useCrates } from "@/engine/server/use-crates"
import { useBoosts } from "@/engine/server/use-boosts"
import { useRoyBalance } from "@/engine/server/use-roy-balance"
import { useDiscordSession } from "@/engine/server/use-discord-session"
import { useMaintenance } from "@/engine/server/use-maintenance"
import { useDevTools } from "@/engine/server/use-dev-tools"

/**
 * Reads the game's server once for the page, through the contract: every
 * hook stands in one place, so the engine and the interface never hold two
 * answers of one route. Exports its component alone, so that a hot update
 * re-renders it in place.
 */
export const ServerProvider = ({ children }: { children: ReactNode }) => {
  const profile = useProfile()
  const quests = useQuests(profile)
  const skins = useSkins()
  const wardrobe = useWardrobeAccount()
  const savedWardrobe = useWardrobe()
  const savedGames = useSavedGames()
  const crates = useCrates()
  const boosts = useBoosts()
  const balance = useRoyBalance()
  const { session, profile: account } = useDiscordSession()
  const maintenance = useMaintenance()
  const dev = useDevTools(profile.refresh)

  const value: ServerState = { profile, quests, skins, wardrobe, savedWardrobe, savedGames, crates, boosts, balance, session, account, maintenance, dev }

  return (
    <ServerContext.Provider value={value}>
      {children}
    </ServerContext.Provider>
  )
}
