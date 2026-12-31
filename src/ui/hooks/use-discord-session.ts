import { useEffect, useState } from "react"

export interface DiscordProfile {
  /** The Discord id of the player: where their portrait is read. */
  id: string
  name: string
  avatarUrl: string
}

export type DiscordSession = "checking" | "allowed" | "signed-out" | "offline"

/** Whether this browser may play, as the server says. */
export const useDiscordSession = () => {
  const [session, setSession] = useState<DiscordSession>("checking")
  const [profile, setProfile] = useState<DiscordProfile | null>(null)

  useEffect(() => {
    let disposed = false
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`)

        const { required, user } = (await response.json()) as {
          required: boolean
          user: DiscordProfile | null
        }

        if (disposed) return

        setProfile(user)
        setSession(!required || user ? "allowed" : "signed-out")
      })
      .catch((error: unknown) => {
        console.error("Cannot check the Discord session", error)
        if (!disposed) setSession("offline")
      })
    return () => {
      disposed = true
    }
  }, [])

  return { session, profile }
}
