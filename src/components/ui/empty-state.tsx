import type { ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface EmptyStateProps {
  icon: IconName
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}

/** What a place says while it holds nothing: why, and the way out. */
export const EmptyState = ({ icon, title, description, action, className }: EmptyStateProps) => (
  <div
    className={cn(
      "px-block flex flex-col items-center gap-12 p-32 text-center [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-stair",
      className,
    )}
  >
    <span className="text-text-faint">
      <PixelIcon name={icon} className="size-[calc(48*var(--ui-unit))]" />
    </span>
    <h3 className="font-display text-xl leading-none tracking-[var(--track)] text-text uppercase">{title}</h3>
    {description ? <p className="max-w-prose text-md text-pretty text-text-dim">{description}</p> : null}
    {action ? <div className="mt-8">{action}</div> : null}
  </div>
)
