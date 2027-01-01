import { useEffect, useState } from "react"
import { parseChapterStats, type ChapterStats } from "@/shared/types/stats"

const URL = "/api/stats/royaume"

/** @returns `null` when the server does not answer statistics: nothing is shown then. */
const request = async (init?: RequestInit) => {
  try {
    const response = await fetch(URL, init)
    return response.ok ? parseChapterStats(await response.json()) : null
  } catch {
    return null
  }
}

/** The statistics of the chapter, read once. `undefined` while they load. */
export const useChapterStats = () => {
  const [stats, setStats] = useState<ChapterStats | null>()
  useEffect(() => {
    void request().then(setStats)
  }, [])
  return stats
}

/**
 * Tells the server how far the run got, at each new wave and at the victory.
 *
 * @returns The statistics that count this wave, `null` until they are known.
 */
export const useProgressReport = (wave = 0, completed = false) => {
  const [answer, setAnswer] = useState<{
    wave: number
    completed: boolean
    stats: ChapterStats
  } | null>(null)

  useEffect(() => {
    if (!wave) return

    void request({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wave, completed }),
    }).then((stats) => setAnswer(stats && { wave, completed, stats }))
  }, [wave, completed])

  return answer?.wave === wave && answer.completed === completed ? answer.stats : null
}
