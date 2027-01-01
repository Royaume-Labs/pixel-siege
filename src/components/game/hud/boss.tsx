import type { HudBoss } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudBossBarProps {
  boss: HudBoss
  className?: string
}

/** The mega boss, under the compass: its life cut by its stages, whole in colour while it can be hurt, grey while it changes stage. */
export const HudBossBar = ({ boss, className }: HudBossBarProps) => {
  const share = Math.max(0, Math.min(100, (100 * boss.health) / Math.max(1, boss.maxHealth)))
  return (
    <HudFrame className={cn("flex w-[calc(480*var(--ui-unit))] flex-col gap-6 p-10", className)} aria-label={`Boss : ${boss.name}`}>
      <span className="flex items-center justify-between gap-8">
        <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{boss.name}</span>
        <span className="font-mono text-2xs tracking-[var(--track)] text-text-faint uppercase">
          Palier {boss.stage} / {boss.stages}
        </span>
      </span>
      <div
        className="px-block relative h-12 [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line-strong)] px-notch"
        role="meter"
        aria-label="Vie du boss"
        aria-valuemin={0}
        aria-valuemax={boss.maxHealth}
        aria-valuenow={boss.health}
      >
        <span
          className={cn("absolute inset-y-2 left-2 transition-[width] duration-[var(--duration-slow)]", boss.guarded ? "bg-steel/60" : "bg-siege")}
          style={{ width: `calc(${share}% - 4 * var(--ui-unit))` }}
        />
        {Array.from({ length: boss.stages - 1 }, (_, at) => (
          <span key={at} aria-hidden className="absolute inset-y-0 w-2 bg-void" style={{ left: `${((at + 1) * 100) / boss.stages}%` }} />
        ))}
      </div>
      <span className="flex items-center justify-between font-mono text-2xs text-text-dim tabular-nums">
        <span className="flex items-center gap-6">
          <PixelIcon name="skull" className="text-siege-bright" />
          {boss.guarded ? "Invulnérable" : "Encaisse"}
        </span>
        <span>
          {formatNumber(boss.health)} / {formatNumber(boss.maxHealth)} PV
        </span>
      </span>
    </HudFrame>
  )
}
