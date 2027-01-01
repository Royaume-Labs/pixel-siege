import type { HudAnnouncement } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

export interface HudAnnouncementBannerProps {
  announcement: HudAnnouncement
  className?: string
}

/** A wave that starts, centre of the scene: the number huge over a band of SIEGE, what the wave brings, and where the player stands among the others. */
export const HudAnnouncementBanner = ({ announcement, className }: HudAnnouncementBannerProps) => (
  <div className={cn("pointer-events-none flex animate-rise-in flex-col items-center gap-6 text-center", className)} role="status">
    <span className="font-pixel text-xs leading-none tracking-[var(--track-wide)] text-text-dim uppercase">Début de la vague</span>
    <span className="relative flex flex-col items-center">
      <span className="text-8xl font-display leading-none tracking-[var(--track-tight)] text-text tabular-nums [text-shadow:var(--px-lift)]">
        {formatNumber(announcement.wave)}
      </span>
      <span aria-hidden className="mt-4 h-6 w-[calc(160*var(--ui-unit))] bg-siege" />
    </span>
    <span className="font-mono text-sm text-text-dim tabular-nums">Sur {formatNumber(announcement.total)}</span>
    {announcement.headline ? (
      <span className="font-display text-2xl leading-none tracking-[var(--track)] text-roy uppercase">{announcement.headline}</span>
    ) : null}
    {announcement.standing ? <span className="text-sm text-text-dim">{announcement.standing}</span> : null}
  </div>
)
