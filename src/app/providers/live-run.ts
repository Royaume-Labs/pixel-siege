import { useEffect, useState } from "react"
import type { LiveRun } from "@/engine/port"
import type { PlayerProfile, RunInProgress } from "@/types/profile"
import type { DifficultyId } from "@/types/releases"
import { modeOf } from "@/data/modes"

/*
 * The run in progress as the screens read it: the run the game holds, from
 * its first second and before any save; out of a run, the save the player
 * holds. The browser's list of saves learns of a run only at its first
 * save: the pause of a run just started would say that none stands.
 */

/** Milliseconds between two reads of the run under way: what the screens outside it say of it follows a step behind. */
const READ_EVERY = 500

const DIFFICULTIES: readonly DifficultyId[] = ["easy", "normal", "hard", "nightmare"]

const SAME: readonly (keyof LiveRun)[] = ["wave", "waveCount", "score", "kills", "difficulty", "startedAt"]

/** Whether two reads say the same run: the same object is kept then, and nothing re-renders. */
const sameRun = (one: LiveRun | null, other: LiveRun | null) =>
  one === other || (!!one && !!other && SAME.every((key) => one[key] === other[key]) && JSON.stringify(one.players) === JSON.stringify(other.players))

/** The run the game holds, as a run left where it was: the mode of the game, the players of the session. */
export const runLiveOf = (live: LiveRun, id: string, profile: Pick<PlayerProfile, "standing">): RunInProgress => ({
  id,
  mode: modeOf("kingdom").name,
  difficulty: DIFFICULTIES.find((entry) => entry === live.difficulty) ?? "normal",
  wave: live.wave,
  waveCount: live.waveCount,
  score: live.score,
  kills: live.kills,
  startedAt: live.startedAt,
  players: live.players.map((player) => ({ name: player.name ?? "", level: profile.standing.level, host: player.seat === 0 })),
})

/** The run in progress: the one the game holds when it holds one, else the save the player holds. */
export const useLiveRun = (read: (() => LiveRun | null) | undefined): LiveRun | null => {
  const [live, setLive] = useState<LiveRun | null>(null)

  useEffect(() => {
    if (!read) return undefined

    const tick = () => {
      const next = read()
      setLive((held) => (sameRun(held, next) ? held : next))
    }
    tick()
    const timer = window.setInterval(tick, READ_EVERY)

    return () => window.clearInterval(timer)
  }, [read])

  return live
}
