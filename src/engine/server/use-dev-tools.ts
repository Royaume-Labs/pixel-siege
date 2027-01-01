/*
 * The development tools of the owner: give XP, set a level, receive ROY on
 * the development bank. The routes exist on the development server alone,
 * and the panel that calls them is loaded in development alone too.
 */
import { useCallback } from "react"
import type { Profile } from "@/engine/server/profile"
import { answerOf, jsonBody, type Answer } from "@/engine/server/answer"

/** What a call answered, as the player reads it; `""` when it went through. */
export type DevAnswer = string

/** What a refusal of the development routes says. */
const refusal = ({ status, code }: Answer): DevAnswer => {
  if (status === 403) return code === "not-dev" ? "La vraie banque n’est pas touchée par les outils de développement." : "Refusé par le serveur."
  if (status === 503) return "ROY n’est pas configuré sur ce serveur."

  return `Le serveur a refusé (${status}).`
}

/**
 * The three calls of the development tools. Each answers `""` when it went
 * through, and the profile is read again so that every screen follows.
 */
export const useDevTools = (refresh: () => Promise<Profile | null>) => {
  const call = useCallback(async (route: string, body: object): Promise<DevAnswer> => {
    try {
      const answer = await answerOf(await fetch(route, jsonBody("POST", body)))

      if (!answer.ok) return refusal(answer)

      await refresh()
      return ""
    } catch (error) {
      console.error("Cannot reach the development tools", error)
      return "Le serveur de développement ne répond pas."
    }
  }, [refresh])

  /** Adds XP, or takes some away with a negative number. */
  const giveXp = useCallback((xp: number) => call("/api/dev/xp", { xp }), [call])

  /** Sets the level inside a prestige. */
  const setLevel = useCallback((level: number, prestige: number) => call("/api/dev/level", { level, prestige }), [call])

  /** Pays ROY on the development bank. */
  const giveRoy = useCallback((amount: number) => call("/api/dev/roy", { amount }), [call])

  return { giveXp, setLevel, giveRoy }
}
