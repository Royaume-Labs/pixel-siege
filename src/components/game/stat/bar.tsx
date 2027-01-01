import { MAX_LEVEL } from "@/data/shop/weapon/stats"
import { cn } from "@/lib/cn"

export interface StatBarProps {
  label: string
  /** The levels the weapon has on the characteristic. */
  level: number
  /** What the attachments add to it, or take when under zero. */
  delta?: number
  className?: string
}

/** A characteristic of a weapon as the casier shows it: a square a level, the levels it has in steel, what the attachments add in green and take off in red. */
export const StatBar = ({ label, level, delta = 0, className }: StatBarProps) => {
  const kept = Math.max(0, level + Math.min(0, delta))
  const lost = Math.min(level, Math.max(0, -delta))
  const gained = Math.max(0, delta)
  const squares = Array.from({ length: MAX_LEVEL + Math.max(0, kept + gained - MAX_LEVEL) }, (_, at) =>
    at < kept ? "bg-steel" : at < kept + lost ? "bg-danger" : at < kept + lost + gained ? "bg-success" : "bg-bg-active",
  )
  const said = delta === 0 ? String(level) : `${level + delta} (${delta > 0 ? "+" : "−"}${Math.abs(delta)})`
  return (
    <div className={cn("flex items-center gap-12", className)}>
      <span className="w-[calc(100*var(--ui-unit))] shrink-0 truncate text-xs text-text-dim uppercase">{label}</span>
      <span className="flex min-w-0 flex-1 gap-4" role="img" aria-label={`${label} : ${said}`}>
        {squares.map((colour, at) => (
          <span key={at} className={cn("h-10 flex-1", colour)} />
        ))}
      </span>
      <span
        className={cn(
          "w-[calc(72*var(--ui-unit))] shrink-0 text-right font-mono text-xs tabular-nums",
          delta > 0 ? "text-success" : delta < 0 ? "text-danger" : "text-text",
        )}
      >
        {said}
      </span>
    </div>
  )
}
