/*
 * The quests of the player, as the server keeps them: the series of the day
 * and how far each quest went. The browser only shows what is counted;
 * `claim` takes the reward of a finished quest and reads the profile again,
 * since the reward moved the standing.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import type { QuestClaim, QuestsAnswer } from "@/shared/types/quests"
import { answerOf, jsonBody, type Answer } from "@/engine/server/answer"

/** What a claim answered: the reward, why not, or `null` for a request that failed. */
export type ClaimAnswer = QuestClaim | "not-done" | "claimed" | null

const claimOf = ({ ok, status, code, body }: Answer): ClaimAnswer => {
  if (ok) return (body as QuestClaim | null) ?? null
  if (status === 409) return code === "claimed" ? "claimed" : "not-done"

  return null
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
      const answer = await answerOf(await fetch("/api/profile/quests"))

      if (answer.status === 401 || answer.status === 503) {
        if (mounted.current) {
          setQuests(null)
          setFailed(false)
        }
        return null
      }
      if (!answer.ok) throw new Error(`Status ${answer.status}`)

      const kept = (answer.body as QuestsAnswer | null) ?? null

      if (mounted.current) {
        setQuests(kept)
        setFailed(false)
      }

      return kept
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
      const answer = await answerOf(await fetch("/api/profile/quests/claim", jsonBody("POST", { quest: id })))
      const taken = claimOf(answer)

      // The reward moved the standing: the profile is the server's to read again.
      if (taken && typeof taken === "object" && mounted.current) {
        setQuests((held) => (held ? { ...held, slots: held.slots.map((slot) => (slot.id === id ? taken.slot : slot)) } : held))
        void player.refresh()
      }

      return taken
    } catch (error) {
      console.error("Cannot claim the quest", error)
      return null
    } finally {
      if (mounted.current) setBusy(false)
    }
  }, [player])

  /** The quests done whose reward waits. */
  const done = quests?.slots.filter(({ done: over, claimed }) => over && !claimed) ?? []

  return { quests, failed, pending, busy, done, refresh, claim }
}

export type Quests = ReturnType<typeof useQuests>
