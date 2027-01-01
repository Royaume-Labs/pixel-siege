import { BOOSTS } from "@/data/boosts"
import { formatDuration } from "@/lib/format"
import type { BoostRunning, BoostStock } from "@/types/profile"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface BoostChipProps {
  running: BoostRunning | null
  stock: readonly BoostStock[]
  now: number
  onClick?: () => void
  className?: string
}

/** The boost of XP as a chip: the one running with its time left, else what waits in reserve. */
export const BoostChip = ({ running, stock, now, onClick, className }: BoostChipProps) => {
  const reserve = stock.reduce((sum, item) => sum + item.count, 0)
  if (!running && reserve === 0) return null
  const text = running ? `×${BOOSTS[running.id].multiplier} XP · ${formatDuration((running.endsAt - now) / 1000)}` : `Boost en réserve · ${reserve}`
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={running ? `Boost d'XP actif, ${text}` : `Boosts d'XP en réserve : ${reserve}`}
      className={cn(
        "px-block flex h-32 items-center gap-8 px-12 text-sm font-semibold whitespace-nowrap px-focus transition-colors px-notch",
        running
          ? "text-roy-bright [--px-fill:var(--color-roy-soft)] [--px-line:var(--color-roy)] hover:[--px-line:var(--color-roy-bright)]"
          : "text-text-dim [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] hover:text-text hover:[--px-line:var(--color-steel)]",
        "disabled:cursor-default",
        className,
      )}
    >
      <PixelIcon name="bolt" className="text-roy" />
      <span className="font-mono whitespace-nowrap tabular-nums">{text}</span>
    </button>
  )
}
