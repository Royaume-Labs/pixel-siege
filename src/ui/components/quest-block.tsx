/*
 * One quest of the day on the home, as a line of a list: what to do, how far,
 * what it gives. A finished one is marked and offers its reward, the only
 * thing to press on the panel; a reward taken is only marked.
 */
import type { QuestSlot } from "@/shared/types/quests"
import { Button } from "@/ui/components/button"
import { RoyIcon } from "@/ui/components/roy-icon"
import { formatNumber } from "@/ui/screens/hud-format"

export interface QuestBlockProps {
  quest: QuestSlot
  /** Takes the reward of a finished quest; the only press on the panel. */
  onClaim?: (id: string) => void
  /** A claim is being answered. */
  busy?: boolean
}

export const DONE = "Complété"

/** The reward of a quest as the player reads it: « +450 XP · +20 ROY », the ROY only where there is one. */
export const rewardLine = ({ xp, roy }: Pick<QuestSlot, "xp" | "roy">) =>
  [`+${formatNumber(xp)} XP`, ...(roy > 0 ? [`+${formatNumber(roy)} ROY`] : [])].join(" · ")

export const QuestBlock = ({ quest, onClaim, busy = false }: QuestBlockProps) => {
  const { label, progress, goal, done, claimed } = quest
  const finished = done || claimed

  return (
    <li className="flex flex-col gap-4 border-l-2 pl-8" aria-label={`${label} ${finished ? DONE : ""}`.trim()} data-done={finished ? "true" : undefined}>
      <p className={`m-0 text-ui ${finished ? "text-text-dim line-through" : "text-text"}`}>{label}</p>
      <p className="m-0 flex items-center gap-8 text-ui-sm text-text-dim" aria-label={`Progression ${formatNumber(progress)} sur ${formatNumber(goal)}`}>
        <span className="hud-figure">
          {formatNumber(progress)} / {formatNumber(goal)}
        </span>
        <span className="hud-figure text-accent">{rewardLine(quest)}</span>
        {finished && (
          <span className="flex items-center gap-2 text-success">
            <svg viewBox="0 0 12 12" width="12" height="12" shapeRendering="crispEdges" aria-hidden="true">
              <path fill="currentColor" d="M2 5h2v2H2zm4 2h2v2H6zm2-4h2v2H8zM4 7h2v2H4z" />
            </svg>
            {DONE}
          </span>
        )}
      </p>
      {done && !claimed && onClaim && (
        <Button size="small" className="self-start" disabled={busy} onClick={() => onClaim(quest.id)}>
          RÉCUPÉRER
        </Button>
      )}
    </li>
  )
}
