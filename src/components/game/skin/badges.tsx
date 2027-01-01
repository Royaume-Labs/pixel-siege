import type { SkinDefinition } from "@/types/shop"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { Badge } from "@/components/ui/badge"
import { TONE_COLOUR, type ColourTone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface SkinBadgesProps {
  skin: Pick<SkinDefinition, "glow" | "anim">
  /** Only the mark of each, side by side, for a row where the names do not fit. */
  compact?: boolean
  className?: string
}

const EFFECTS: readonly {
  flag: "glow" | "anim"
  label: string
  tone: ColourTone
  icon: IconName
}[] = [
  { flag: "glow", label: "Lumineux", tone: "roy", icon: "star" },
  { flag: "anim", label: "Animé", tone: "info", icon: "play" },
]

/** What makes a skin more than a colour: it moves, or it shines. */
export const SkinBadges = ({ skin, compact = false, className }: SkinBadgesProps) => {
  const effects = EFFECTS.filter(({ flag }) => skin[flag])
  if (effects.length === 0) return null
  return (
    <span className={cn("inline-flex items-center", compact ? "gap-4" : "gap-6", className)}>
      {effects.map(({ flag, label, tone, icon }) =>
        compact ? (
          <span
            key={flag}
            title={label}
            className="px-block inline-flex size-20 items-center justify-center [--px-fill:color-mix(in_srgb,var(--color)_16%,transparent)] [--px-line:transparent] px-notch"
            style={{ "--color": `var(${TONE_COLOUR[tone]})` } as React.CSSProperties}
          >
            <PixelIcon name={icon} className="text-(--color)" />
          </span>
        ) : (
          <Badge key={flag} tone={tone} icon={icon}>
            {label}
          </Badge>
        ),
      )}
    </span>
  )
}
