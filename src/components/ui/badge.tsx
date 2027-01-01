import type { ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { TONE_COLOUR, type ColourTone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export type BadgeLook = "soft" | "solid" | "outline"

export interface BadgeProps {
  children: ReactNode
  tone?: ColourTone
  look?: BadgeLook
  icon?: IconName
  className?: string
}

const LOOKS: Record<BadgeLook, string> = {
  soft: "text-(--badge) [--px-fill:color-mix(in_srgb,var(--badge)_16%,transparent)] [--px-line:transparent]",
  solid: "text-bg [--px-fill:var(--badge)] [--px-line:color-mix(in_srgb,var(--badge)_65%,white)]",
  outline: "text-(--badge) [--px-fill:transparent] [--px-line:var(--badge)]",
}

/** A short label in a notch of its colour: a state, a rarity, a kind. */
export const Badge = ({ children, tone = "steel", look = "soft", icon, className }: BadgeProps) => (
  <span
    className={cn(
      "px-block inline-flex h-20 items-center gap-4 px-8 font-pixel text-2xs leading-none tracking-[var(--track)] whitespace-nowrap uppercase select-none px-notch",
      LOOKS[look],
      tone === "roy" && look === "solid" && "text-roy-ink",
      className,
    )}
    style={{ "--badge": `var(${TONE_COLOUR[tone]})` } as React.CSSProperties}
  >
    {icon ? <PixelIcon name={icon} /> : null}
    {children}
  </span>
)
