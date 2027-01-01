import { QUEST_TIERS, WEEKLY_META } from "@/data/quest-meta"
import type { QuestSlot } from "@/types/quests"
import { ProgressBar } from "@/components/ui/progress-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { RewardChips } from "@/components/game/reward-chips"
import { cn } from "@/lib/cn"

export interface QuestCardProps {
  quest: QuestSlot
  onClaim?: (id: string) => void
  busy?: boolean
  compact?: boolean
  className?: string
}

/** A quest as the player meets it: what to do, how far on one line, what it gives, and the reward to take once done. */
export const QuestCard = ({ quest, onClaim, busy = false, compact = false, className }: QuestCardProps) => {
  const meta = quest.cadence === "weekly" ? WEEKLY_META : QUEST_TIERS[quest.tier]
  const done = quest.progress >= quest.goal
  const claimable = done && !quest.claimed && Boolean(onClaim)
  return (
    <article
      className={cn(
        "px-block flex flex-col px-texture-dither [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch",
        compact ? "gap-10 p-12" : "gap-12 p-16",
        className,
      )}
    >
      {done && quest.claimed ? (
        <span aria-hidden className="px-block absolute inset-0 animate-reveal [--px-fill:transparent] [--px-line:var(--color-success)] px-notch" />
      ) : null}
      <div className="flex items-center justify-between gap-8">
        <Badge tone={meta.tone} look="soft" icon={quest.cadence === "weekly" ? "star" : undefined}>
          {meta.label}
        </Badge>
        {quest.claimed ? (
          <span className="both flex animate-fade-in items-center gap-6 font-pixel text-2xs tracking-[var(--track)] text-success uppercase [animation-delay:350ms]">
            <PixelIcon name="check" />
            Récupéré
          </span>
        ) : null}
      </div>
      <p className={cn("font-semibold text-text", compact ? "text-sm" : "text-md", quest.claimed && "text-text-dim line-through decoration-2")}>
        {quest.label}
      </p>
      <ProgressBar
        value={quest.progress}
        max={quest.goal}
        tone={done ? "success" : meta.tone}
        size="sm"
        ariaLabel={`${quest.label} : ${quest.progress} sur ${quest.goal}`}
        className="w-full"
      />
      <div className="flex items-center justify-between gap-12">
        <RewardChips
          rewards={[
            { kind: "xp", amount: quest.xp },
            { kind: "roy", amount: quest.roy },
          ]}
        />
        {claimable ? (
          <Button size="sm" variant="primary" icon="check" loading={busy} onClick={() => onClaim?.(quest.id)}>
            Récupérer
          </Button>
        ) : (
          <span className="ml-auto shrink-0 font-mono text-xs whitespace-nowrap text-text-dim tabular-nums">
            {quest.progress} / {quest.goal}
          </span>
        )}
      </div>
    </article>
  )
}
