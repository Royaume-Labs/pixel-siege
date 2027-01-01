import { cn } from "@/lib/cn"

export interface HudLifeProps {
  /** Seconds before getting back up for one who is down; `0` once the winds are spent. */
  reviveIn?: number | null
  dead?: boolean
  className?: string
}

/** What becomes of the player who fell, centre of the scene: down and counting, or out of the run. */
export const HudLife = ({ reviveIn, dead = false, className }: HudLifeProps) => {
  if (dead) {
    return (
      <p
        className={cn(
          "animate-rise-in text-center font-display text-6xl leading-none tracking-[var(--track)] text-danger uppercase [text-shadow:var(--px-lift)]",
          className,
        )}
        role="status"
      >
        Vous êtes mort
      </p>
    )
  }
  if (reviveIn === undefined || reviveIn === null) return null
  return (
    <div className={cn("flex animate-rise-in flex-col items-center gap-6 text-center", className)} role="status">
      <span className="font-display text-4xl leading-none tracking-[var(--track)] text-danger uppercase [text-shadow:var(--px-lift)]">À terre</span>
      <span className="font-mono text-sm text-text-dim tabular-nums">
        {reviveIn > 0 ? `Retour dans ${Math.ceil(reviveIn)} s` : "Plus aucun second souffle"}
      </span>
    </div>
  )
}
