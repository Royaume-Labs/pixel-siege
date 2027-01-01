import { cn } from "@/lib/cn"

export interface SpinnerProps {
  label?: string
  className?: string
}

/** A square ring turning by eighths of a turn: the loading mark of the interface. */
export const Spinner = ({ label = "Chargement", className }: SpinnerProps) => (
  <div role={label ? "status" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
    <div className={cn("relative size-[calc(20*var(--ui-unit))] animate-spin-steps", className)}>
      <div className="absolute inset-0 border-[3px] border-steel-soft" />
      <div className="absolute inset-0 border-[3px] border-transparent border-t-current" />
    </div>
  </div>
)
