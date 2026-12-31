/*
 * The quests of the player, as the server keeps them: the series of the day
 * and how far each quest went. The browser only shows what is counted;
 * `claim` takes the reward of a finished quest and reads the profile again,
 * since the reward moved the standing. The pause screen asks `refresh` when
 * it opens, and every few seconds while it stays open.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import type { QuestClaim, QuestsAnswer } from "@/shared/types/quests"

/** What a claim answered: the reward, why not, or `null` for a request that failed. */
export type ClaimAnswer = QuestClaim | "not-done" | "claimed" | null

const bodyOf = async (response: Response) => {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export const useQuests = (player: { refresh: () => Promise<unknown> }) => {
  const [quests, setQuests] = useState<QuestsAnswer | null>(null)
  /** The last read failed: the next action of the player reads again. */
  const [failed, setFailed] = useState(false)
  /** True until the server answered once. */
  const [pending, setPending] = useState(true)
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const read = useCallback(async () => {
    try {
      const response = await fetch("/api/profile/quests")

      if (response.status === 401 || response.status === 503) {
        if (mounted.current) {
          setQuests(null)
          setFailed(false)
        }
        return null
      }
      if (!response.ok) throw new Error(`Status ${response.status}`)

      const read: QuestsAnswer = await response.json()

      if (mounted.current) {
        setQuests(read)
        setFailed(false)
      }
      return read
    } catch (error) {
      console.error("Cannot read the quests", error)

      if (mounted.current) {
        setQuests(null)
        setFailed(true)
      }
      return null
    } finally {
      if (mounted.current) setPending(false)
    }
  }, [])

  useEffect(() => {
    void read()
  }, [read])

  const refresh = useCallback(() => read(), [read])

  const claim = useCallback(async (id: string): Promise<ClaimAnswer> => {
    setBusy(true)

    try {
      const response = await fetch("/api/profile/quests/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quest: id }),
      })
      const body = (await bodyOf(response)) as (QuestClaim & { error?: ClaimAnswer }) | null

      if (response.status === 409) return body?.error === "claimed" ? "claimed" : "not-done"
      if (!response.ok) return null

      if (mounted.current) {
        setQuests((held) => (held ? { ...held, slots: held.slots.map((slot) => (slot.id === id ? body!.slot : slot)) } : held))
        // The reward moved the standing: the profile is the server's to read again.
        void player.refresh()
      }
      return body
    } catch (error) {
      console.error("Cannot claim the quest", error)
      return null
    } finally {
      if (mounted.current) setBusy(false)
    }
  }, [player])

  /** The quests done whose reward waits. */
  const done = quests?.slots.filter(({ done, claimed }) => done && !claimed) ?? []

  return { quests, failed, pending, busy, done, refresh, claim }
}

export type Quests = ReturnType<typeof useQuests>
