import type { HudHealth, HudPlayerCard } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { ProgressBar } from "@/components/ui/progress-bar"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { RoyIcon } from "@/components/game/roy-icon"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudVitalsProps {
  card: HudPlayerCard
  health: HudHealth
  guard: number
  stamina?: HudHealth
  /** Second winds left. */
  winds?: number
  credits?: number | null
  className?: string
}

const TRACK = "px-block relative [--px-border:1px] [--px-fill:var(--color-bg)] px-notch"

/** The width of a fill inset by two units on each side of its track, for a share of the scale. */
const fill = (value: number, scale: number) => `calc(${Math.max(0, Math.min(100, (100 * value) / Math.max(1, scale)))}% - 4 * var(--ui-unit))`

/** The player's life, bottom left: who they are, the shield as a thin steel bar over the health while there is one, the health under it, their endurance, the ROY they hold, and the winds left. Both bars are measured on the same scale, as the game does. */
export const HudVitals = ({ card, health, guard, stamina, winds, credits, className }: HudVitalsProps) => {
  const low = health.current > 0 && health.current <= health.max * 0.3
  const scale = Math.max(health.max, health.current, guard, 1)
  return (
    <HudFrame className={cn("flex w-[calc(300*var(--ui-unit))] flex-col gap-8 p-12", className)}>
      <div className="flex items-center gap-10">
        <span className="px-block flex size-40 shrink-0 items-center justify-center font-display text-xl leading-none text-steel-bright [--px-fill:var(--color-steel-soft)] [--px-line:var(--color-steel)] px-notch">
          {card.name.charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{card.name}</span>
          <ProgressBar value={card.into} max={1} tone="roy" size="sm" ariaLabel={`Niveau ${card.level}`} className="[&>div]:h-4" />
        </div>
        <span className="flex items-center gap-4 font-mono text-sm text-text-dim tabular-nums">
          <RoyIcon className="size-16" />
          {credits === null || credits === undefined ? "—" : formatNumber(credits)}
        </span>
      </div>
      <div className="flex flex-col gap-6">
        {guard > 0 ? (
          <div
            className={cn(TRACK, "h-8 [--px-line:var(--color-steel)]")}
            role="meter"
            aria-label="Bouclier"
            aria-valuemin={0}
            aria-valuemax={scale}
            aria-valuenow={guard}
          >
            <span className="absolute inset-y-2 left-2 bg-steel/80" style={{ width: fill(guard, scale) }} />
          </div>
        ) : null}
        <div
          className={cn(TRACK, "h-16 [--px-line:var(--color-line-strong)]")}
          role="meter"
          aria-label="Santé"
          aria-valuemin={0}
          aria-valuemax={scale}
          aria-valuenow={health.current}
        >
          <span className={cn("absolute inset-y-2 left-2 bg-siege", low && "animate-blink bg-siege-bright")} style={{ width: fill(health.current, scale) }} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-8">
        <span className="font-mono text-xs text-text-dim tabular-nums">
          {formatNumber(health.current)}
          {guard > 0 ? <span className="text-steel"> +{formatNumber(guard)}</span> : null}
          <span className="text-text-faint"> / {formatNumber(health.max)}</span>
        </span>
        <div className="flex flex-1 items-center gap-8">
          {stamina ? <ProgressBar value={stamina.current} max={stamina.max} tone="roy" size="sm" ariaLabel="Endurance" className="flex-1 [&>div]:h-4" /> : null}
          {winds !== undefined ? (
            <span className="flex items-center gap-4 font-mono text-xs text-roy tabular-nums" aria-label={`${winds} second souffle${winds > 1 ? "s" : ""}`}>
              <PixelIcon name="wind" />
              {winds}
            </span>
          ) : null}
        </div>
      </div>
    </HudFrame>
  )
}
