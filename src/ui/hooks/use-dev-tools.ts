/*
 * The development tools of the owner: give XP, set a level, receive ROY on
 * the development bank. The routes exist on the development server alone,
 * and the panel that calls them is loaded in development alone too.
 */
import { useCallback } from "react"
import type { Profile } from "@/ui/hooks/use-profile"

/** What a call answered, as the player reads it; `""` when it went through. */
export type DevAnswer = string

const json = (body: object) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

const bodyOf = async (response: Response) => {
  try {
    return ((await response.json()) as { error?: unknown } | null)?.error
  } catch {
    return undefined
  }
}

/** What a refusal of the development routes says. */
const refusal = async (response: Response): Promise<DevAnswer> => {
  if (response.status === 403) return (await bodyOf(response)) === "not-dev"
    ? "La vraie banque n’est pas touchée par les outils de développement."
    : "Refusé par le serveur."
  if (response.status === 503) return "ROY n’est pas configuré sur ce serveur."

  return `Le serveur a refusé (${response.status}).`
}

/**
 * The three calls of the development tools. Each answers `""` when it went
 * through, and the profile is read again so that every screen follows.
 */
export const useDevTools = (refresh: () => Promise<Profile | null>) => {
  const call = useCallback(async (route: string, body: object): Promise<DevAnswer> => {
    try {
      const response = await fetch(route, json(body))

      if (!response.ok) return refusal(response)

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
