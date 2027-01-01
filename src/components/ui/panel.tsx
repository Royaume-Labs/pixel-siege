import type { ElementType, HTMLAttributes } from "react"
import { cn } from "@/lib/cn"

export type PanelVariant = "raised" | "plate" | "overlay" | "ghost" | "sunken"
export type PanelPadding = "none" | "sm" | "md" | "lg"

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  variant?: PanelVariant
  padding?: PanelPadding
  corner?: "notch" | "stair"
  texture?: "none" | "dither" | "grid"
  hover?: boolean
  lift?: boolean
  as?: ElementType
}

const VARIANTS: Record<PanelVariant, string> = {
  raised: "[--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)]",
  plate: "[--px-fill:var(--color-plate)] [--px-line:var(--color-line-strong)] [--px-shadow:var(--px-lift)]",
  overlay: "[--px-fill:var(--color-bg-overlay)] [--px-line:var(--color-line-strong)]",
  ghost: "[--px-fill:transparent] [--px-line:var(--color-line)]",
  sunken: "[--px-fill:var(--color-bg)] [--px-line:var(--color-line)]",
}

const PADDING: Record<PanelPadding, string> = { none: "", sm: "p-12", md: "p-20", lg: "p-28" }

const TEXTURES = { none: "", dither: "px-texture-dither", grid: "px-texture-grid" }

/** A surface of the interface: a plate cut to the pixel corner, with a frame of two pixels. */
export const Panel = ({
  variant = "raised",
  padding = "md",
  corner = "stair",
  texture = "none",
  hover = false,
  lift = false,
  as: Tag = "section",
  className,
  ...rest
}: PanelProps) => (
  <Tag
    className={cn(
      "px-block",
      corner === "notch" ? "px-notch" : "px-stair",
      VARIANTS[variant],
      TEXTURES[texture],
      PADDING[padding],
      hover && "transition-colors hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-line-strong)]",
      lift && "[--px-shadow:var(--px-lift)]",
      className,
    )}
    {...rest}
  />
)
