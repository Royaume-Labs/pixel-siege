import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface DividerProps {
  label?: ReactNode
  className?: string
}

/** A line between two parts, with the name of the part under it when it has one. */
export const Divider = ({ label, className }: DividerProps) =>
  label ? (
    <div role="separator" className={cn("flex items-center gap-12", className)}>
      <span className="h-2 min-w-12 flex-1 bg-line" />
      <span className="font-pixel text-2xs tracking-[var(--track)] whitespace-nowrap text-text-faint uppercase">{label}</span>
      <span className="h-2 min-w-12 flex-1 bg-line" />
    </div>
  ) : (
    <div role="separator" className={cn("h-2 bg-line", className)} />
  )
