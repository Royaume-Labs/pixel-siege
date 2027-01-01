import { formatNumber } from "@/lib/format"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudBoostProps {
  multiplier: number
  seconds: number
  className?: string
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(Math.round(seconds % 60)).padStart(2, "0")}`

/** The boost running, top right: what it multiplies, and the time left of it, in the gold of the ROY. */
export const HudBoost = ({ multiplier, seconds, className }: HudBoostProps) => (
  <HudFrame className={cn("flex h-44 items-center gap-8 px-12 [--px-line:var(--color-roy)]", className)} role="status">
    <PixelIcon name="bolt" className="text-roy" />
    <span className="font-display text-xl leading-none tracking-[var(--track)] text-roy uppercase">
      XP <span className="text-text">×{formatNumber(multiplier)}</span>
    </span>
    <span className="font-mono text-sm text-roy-bright tabular-nums">{clock(seconds)}</span>
  </HudFrame>
)
