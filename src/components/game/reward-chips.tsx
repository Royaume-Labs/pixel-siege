import { PixelIcon } from "@/components/icons/pixel-icon"
import { RoyIcon } from "@/components/game/roy-icon"
import { cn } from "@/lib/cn"

export interface Reward {
  kind: "xp" | "roy"
  amount: number
}

export interface RewardChipsProps {
  rewards: readonly Reward[]
  className?: string
}

/** What an action gives, a chip a kind: the XP and the ROY of a quest, a crate, a trophy. */
export const RewardChips = ({ rewards, className }: RewardChipsProps) => (
  <ul className={cn("flex flex-wrap items-center gap-16", className)}>
    {rewards.map((reward) => (
      <li key={reward.kind} className="flex items-center gap-6 text-xs text-text-dim">
        {reward.kind === "roy" ? <RoyIcon className="size-[calc(14*var(--ui-unit))]" /> : <PixelIcon name="bolt" className="text-roy-bright" />}
        <span className="font-mono text-text tabular-nums">+{reward.amount}</span>
        {reward.kind.toUpperCase()}
      </li>
    ))}
  </ul>
)
