import type { ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { TONE_TEXT, type Tone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface StatTileProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: Tone
  icon?: IconName
  /** `sm` for a tile among others in a narrow place: the figure smaller, the padding tighter. */
  size?: "md" | "sm"
  className?: string
}

const SIZES = { md: "gap-6 p-16", sm: "gap-4 p-12" } as const
const FIGURES = { md: "text-4xl", sm: "text-2xl" } as const

/** A figure of the player as a tile: what it counts over it, the figure big. */
export const StatTile = ({ label, value, hint, tone = "dim", icon, size = "md", className }: StatTileProps) => (
  <div className={cn("px-block flex flex-col [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch", SIZES[size], className)}>
    <span className="flex items-center justify-between gap-8">
      <span className="font-pixel text-2xs leading-none tracking-[var(--track)] text-text-faint uppercase">{label}</span>
      {icon ? <PixelIcon name={icon} className="text-text-faint" /> : null}
    </span>
    <span
      className={cn(
        "font-display leading-none tracking-[var(--track-tight)] whitespace-nowrap tabular-nums",
        FIGURES[size],
        tone === "dim" ? "text-text" : TONE_TEXT[tone],
      )}
    >
      {value}
    </span>
    {hint ? <span className="text-2xs leading-snug text-text-dim">{hint}</span> : null}
  </div>
)
