/*
 * The run in progress on the home: what the player needs to come back to it,
 * said where the way back is. The chapter is the one the game has.
 */
import { DIFFICULTIES } from "@/game/data/difficulties"
import type { SaveEntry } from "@/ui/hooks/use-saved-games"
import { formatNumber } from "@/ui/screens/hud-format"

/** How long ago a date was, as the player reads it: « il y a 2 heures », « à l’instant ». */
export const leftAgo = (at: number, now = Date.now()) => {
  const minutes = Math.round((now - at) / 60_000)
  const relative = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" })

  if (minutes < 1) return "à l’instant"
  if (minutes < 60) return relative.format(-minutes, "minute")

  const hours = Math.round(minutes / 60)
  if (hours < 24) return relative.format(-hours, "hour")

  return relative.format(-Math.round(hours / 24), "day")
}

export interface RunInProgressProps {
  run: SaveEntry
  /** The clock, for how long ago; now by default. */
  now?: number
}

/** The run saved, in a line and three figures: where it stands, to take it up again. */
export const RunInProgress = ({ run, now }: RunInProgressProps) => {
  const difficulty = DIFFICULTIES[run.difficulty as keyof typeof DIFFICULTIES]?.label ?? run.difficulty
  const figures: [string, string][] = [
    ["Vague", formatNumber(run.wave)],
    ["Difficulté", difficulty],
    ["Score", formatNumber(run.score)],
  ]

  return (
    <div className="flex flex-col items-start gap-4" aria-label="Partie en cours">
      <p className="ui-heading__kicker">Partie en cours</p>
      <dl className="m-0 flex gap-[calc(var(--ui-unit)*18)]">
        {figures.map(([term, value]) => (
          <div key={term}>
            <dt className="text-[length:calc(var(--ui-unit)*11)] tracking-wider text-text-faint uppercase">{term}</dt>
            <dd className="m-0 text-ui-lg font-semibold text-text">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[length:calc(var(--ui-unit)*12)] text-text-dim">Laissée {leftAgo(run.savedAt, now)}</p>
    </div>
  )
}
