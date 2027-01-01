import type { Figures } from "@/types/statistics"
import { TIER_LABELS, TONE_OF_TIER, TROPHIES } from "@/data/trophies"
import { formatNumber } from "@/lib/format"
import { toneStyle } from "@/components/ui/tone"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Kicker } from "@/components/ui/kicker"
import { ProgressBar } from "@/components/ui/progress-bar"
import { cn } from "@/lib/cn"

export interface TrophiesPanelProps {
  figures: Figures
}

/** The trophies of the kingdom: earned, in their tier's colour; to come, dimmed, with how far the player is. */
export const TrophiesPanel = ({ figures }: TrophiesPanelProps) => {
  const earned = TROPHIES.filter((trophy) => trophy.progress(figures) >= trophy.goal)
  return (
    <div className="flex flex-col gap-16">
      <Kicker tone="roy">
        {earned.length} sur {TROPHIES.length} trophées
      </Kicker>
      <ul className="grid grid-cols-3 gap-12">
        {TROPHIES.map((trophy) => {
          const done = trophy.progress(figures) >= trophy.goal
          const standing = Math.min(trophy.progress(figures), trophy.goal)
          return (
            <li
              key={trophy.id}
              style={toneStyle(TONE_OF_TIER[trophy.tier])}
              className={cn("px-block flex flex-col gap-8 p-16 [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch", !done && "opacity-60")}
            >
              <span className="flex items-center justify-between gap-8">
                <PixelIcon name={trophy.icon} className={cn("size-[calc(32*var(--ui-unit))]", done ? "text-(--tone)" : "text-text-faint")} />
                <span className="font-pixel text-2xs tracking-[var(--track)] text-(--tone) uppercase">{TIER_LABELS[trophy.tier]}</span>
              </span>
              <span className="font-display text-xl leading-none tracking-[var(--track-tight)] text-text uppercase">{trophy.name}</span>
              <span className="text-xs leading-relaxed text-text-dim">{trophy.line}</span>
              {done ? (
                <span className="font-mono text-xs text-(--tone)">Obtenu</span>
              ) : (
                <ProgressBar value={standing} max={trophy.goal} size="sm" label={`${trophy.unit}`} ariaLabel={trophy.name}>
                  <span className="font-mono text-xs text-text-dim tabular-nums">
                    {formatNumber(standing)} / {formatNumber(trophy.goal)}
                  </span>
                </ProgressBar>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
