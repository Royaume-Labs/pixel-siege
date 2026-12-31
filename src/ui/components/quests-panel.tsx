/*
 * The quests of the day on the home, top left: one compact line each, and
 * under them when the next series comes. Nothing to press but the reward of
 * a finished quest. Until the quests open, or when the day holds none, the
 * next level's reward takes their place in the same shape.
 */
import { useEffect, useState } from "react"
import type { Standing } from "@/game/data/progression"
import type { Quests } from "@/ui/hooks/use-quests"
import { formatBoostCountdown } from "@/ui/screens/boost-wording"
import { Panel } from "@/ui/components/panel"
import { NextUnlockBlock } from "@/ui/components/next-unlock-block"
import { QuestBlock } from "@/ui/components/quest-block"

/** The countdown reads the clock again every minute: a minute is all it shows. */
const TICK_MS = 60_000

export interface QuestsPanelProps {
  quests: Quests | null
  /** Where the player stands, for the next reward when the quests hold nothing. */
  standing?: Standing
  onClaim: (id: string) => void
}

/** When the next series comes, as the player reads it; nothing without a series under way. */
export const nextSeriesLine = (endsAt: number | null, now: number) =>
  endsAt === null ? "" : `Prochaine série dans ${formatBoostCountdown(Math.max(0, Math.floor((endsAt - now) / 1000)))}`

export const QuestsPanel = ({ quests, standing, onClaim }: QuestsPanelProps) => {
  const [now, setNow] = useState(() => Date.now())
  const day = quests?.quests ?? null
  const shown = day?.open ? day.slots : []
  const endsAt = day?.endsAt ?? null

  useEffect(() => {
    if (endsAt === null) return undefined

    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [endsAt])

  return (
    <Panel as="aside" className="flex w-400 flex-col gap-8 p-12" aria-label="Quêtes du jour">
      <h2 className="ui-section m-0">QUÊTES DU JOUR</h2>
      {shown.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-8 p-0">
          {shown.map((quest) => (
            <QuestBlock key={quest.id} quest={quest} onClaim={onClaim} busy={quests?.busy} />
          ))}
        </ul>
      ) : (
        standing && (
          <ul className="m-0 flex list-none flex-col gap-8 p-0">
            <NextUnlockBlock standing={standing} />
          </ul>
        )
      )}
      {day?.open && day.endsAt !== null && (
        <p className="m-0 text-ui-sm text-text-dim" role="status">
          {nextSeriesLine(day.endsAt, now)}
        </p>
      )}
    </Panel>
  )
}
