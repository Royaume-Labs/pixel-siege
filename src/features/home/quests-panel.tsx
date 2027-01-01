import { useEffect, useRef, useState } from "react"
import { QUEST_UNLOCK_LEVEL, WEEKLY_UNLOCK_LEVEL } from "@/data/quest-meta"
import { formatDuration } from "@/lib/format"
import type { QuestSeries, QuestSlot } from "@/types/quests"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { useNow, stagger } from "@/hooks/use-browser"
import { Divider } from "@/components/ui/divider"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { QuestCard } from "@/components/game/quest-card"
import { UnlockCondition } from "@/components/game/unlock-condition"
import { cn } from "@/lib/cn"

export interface QuestsPanelProps {
  series: QuestSeries
  level: number
  onClaim: (id: string) => void
  className?: string
}

/** How long a quest just taken stays where it was, the time for its green frame to be drawn. */
const MOVE_MS = 1100

type Section = "daily" | "weekly" | "done"

/** Where a slot is shown: its section, or the one it was taken from while its frame is drawn. */
const sectionOf = (slot: QuestSlot, moving: string | null): Section => {
  if (!slot.claimed || moving === slot.id) return slot.cadence === "weekly" ? "weekly" : "daily"
  return "done"
}

/** The quests of the day with their clock, the one of the week under, and the ones taken at the foot. */
export const QuestsPanel = ({ series, level, onClaim, className }: QuestsPanelProps) => {
  const now = useNow(1000)
  const [moving, setMoving] = useState<string | null>(null)
  // The quests already taken when the panel opens stay where the section of the done puts them: no frame to draw.
  const drawn = useRef(new Set(series.slots.filter((slot) => slot.claimed).map((slot) => slot.id)))
  const open = level >= QUEST_UNLOCK_LEVEL
  const weeklyOpen = level >= WEEKLY_UNLOCK_LEVEL
  const left = Math.max(0, series.endsAt - now)

  useEffect(() => {
    const taken = series.slots.find((slot) => slot.claimed && !drawn.current.has(slot.id))
    if (!taken) return
    drawn.current.add(taken.id)
    setMoving(taken.id)
    const timer = window.setTimeout(() => setMoving(null), MOVE_MS)
    return () => window.clearTimeout(timer)
  }, [series])

  const inSection = (section: Section) => series.slots.filter((slot) => sectionOf(slot, moving) === section)
  const daily = inSection("daily")
  const weekly = inSection("weekly")
  const done = inSection("done")

  return (
    <Panel variant="ghost" padding="none" className={cn("flex min-h-0 flex-col", className)} aria-label="Quêtes">
      <div className="flex items-center justify-between gap-12 px-20 pt-16 pb-12">
        <Kicker>Quêtes du jour</Kicker>
        <span className="flex items-center gap-6 font-mono text-xs text-text-dim tabular-nums" aria-label="Renouvellement dans">
          <PixelIcon name="clock" className="text-text-faint" />
          {formatDuration(left / 1000)}
        </span>
      </div>
      {open ? (
        <div className="scroll-quiet flex min-h-0 flex-col gap-12 overflow-y-auto px-20 pb-16">
          {daily.map((slot, index) => (
            <div key={slot.id} className="shrink-0 animate-rise-in" style={stagger(index, 60)}>
              <QuestCard quest={slot} onClaim={onClaim} compact busy={moving === slot.id} />
            </div>
          ))}
          <Divider label="Hebdomadaire" className="mt-12 shrink-0" />
          {weeklyOpen ? (
            weekly.map((slot) => <QuestCard key={slot.id} quest={slot} onClaim={onClaim} compact busy className="shrink-0" />)
          ) : (
            <div className="flex items-center justify-between gap-12 py-12 text-sm text-text-dim">
              <span>Une grande chasse de sept jours.</span>
              <UnlockCondition level={WEEKLY_UNLOCK_LEVEL} current={level} />
            </div>
          )}
          {done.length > 0 ? (
            <>
              <Divider label="Réalisées" className="mt-12 shrink-0" />
              {done.map((slot) => (
                <QuestCard key={slot.id} quest={slot} compact className="shrink-0 animate-fade-in" />
              ))}
            </>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-12 px-20">
          <p className="text-md text-text-dim">Trois quêtes par jour, une facile, une moyenne, une difficile.</p>
          <UnlockCondition level={QUEST_UNLOCK_LEVEL} current={level} />
        </div>
      )}
    </Panel>
  )
}
