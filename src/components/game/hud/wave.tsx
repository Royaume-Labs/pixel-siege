import type { HudRun } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { HudFrame } from "@/components/game/hud/frame"

export interface HudWaveProps {
  run: HudRun
  className?: string
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.max(0, Math.ceil(seconds % 60))).padStart(2, "0")}`

/** The run, top left: the wave being fought out of all of them, the zombies left, the score; and while a break lasts, the call of the next one. */
export const HudWave = ({ run, className }: HudWaveProps) => (
  <HudFrame className={className ?? "flex w-[calc(240*var(--ui-unit))] flex-col gap-6 p-12"}>
    <span className="font-pixel text-2xs leading-none tracking-[var(--track)] text-text-faint uppercase">Vague · {run.difficulty}</span>
    <span className="flex items-baseline gap-6">
      <span className="font-display text-5xl leading-none tracking-[var(--track-tight)] text-text tabular-nums">{formatNumber(run.wave)}</span>
      <span className="font-display text-xl leading-none text-text-faint tabular-nums">/ {formatNumber(run.waveCount)}</span>
    </span>
    <span className="flex items-center gap-8 font-mono text-sm text-text-dim tabular-nums">
      <PixelIcon name="skull" className="text-siege-bright" />
      {formatNumber(run.remaining)} restants
    </span>
    <span className="flex items-center justify-between gap-8 font-mono text-sm tabular-nums">
      <span className="text-text-faint">Score</span>
      <span className="text-text">{formatNumber(run.score)}</span>
    </span>
    {run.breakSeconds !== null ? (
      <span className="flex items-center gap-8 border-t-2 border-line pt-6 font-mono text-sm text-roy tabular-nums">
        <PixelIcon name="hourglass" />
        Prochaine vague {clock(run.breakSeconds)}
      </span>
    ) : null}
  </HudFrame>
)
