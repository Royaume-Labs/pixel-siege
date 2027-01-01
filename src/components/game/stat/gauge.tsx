import type { ColourTone } from "@/components/ui/tone"
import { TONE_CLASS } from "@/components/ui/tone"
import { share } from "@/lib/format"
import { cn } from "@/lib/cn"

export interface StatGaugeProps {
  label: string
  value: string
  /** The figure against the worst of its kind, between 0 and 1; `null` when there is nothing to compare. */
  share: number | null
  /** The colour of the fill. */
  tone: ColourTone
  className?: string
}

/** A figure of a thing beside its name, and how far it goes against the worst of its kind; a figure everyone shares shows no gauge. */
export const StatGauge = ({ label, value, share: filled, tone, className }: StatGaugeProps) => (
  <div className={cn("flex flex-col gap-8", className)}>
    <div className="flex items-baseline justify-between gap-16">
      <span className="truncate text-sm text-text-dim">{label}</span>
      <span className="font-mono text-base whitespace-nowrap text-text tabular-nums">{value}</span>
    </div>
    {filled === null ? null : (
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(filled * 100)}
        className="px-block h-8 [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch"
      >
        <div className={cn("absolute inset-2", TONE_CLASS[tone])} style={{ width: `round(down, calc((100% - 4px) * ${share(filled, 1).toFixed(4)}), 2px)` }} />
      </div>
    )}
  </div>
)
