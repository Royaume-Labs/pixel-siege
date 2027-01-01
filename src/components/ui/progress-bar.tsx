import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface ProgressBarProps {
  value: number
  max?: number
  tone?: "siege" | "roy" | "steel" | "success" | "info" | "danger"
  size?: "sm" | "md" | "lg"
  label?: string
  ariaLabel?: string
  children?: ReactNode
  indeterminate?: boolean
  className?: string
}

const TONES = { siege: "bg-siege", roy: "bg-roy", steel: "bg-steel", success: "bg-success", info: "bg-info", danger: "bg-danger" }

const SIZES = { sm: "h-8", md: "h-12", lg: "h-20" }

/** A gauge filled to a share, its fill cut to whole pixels. */
export const ProgressBar = ({
  value,
  max = 100,
  tone = "siege",
  size = "md",
  label,
  ariaLabel,
  children,
  indeterminate = false,
  className,
}: ProgressBarProps) => {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {label || children ? (
        <div className="flex items-baseline justify-between gap-12">
          {label ? <span className="text-sm text-text-dim">{label}</span> : <span />}
          {children}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={ariaLabel ?? label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : Math.round(value)}
        className={cn("px-block [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line-strong)] px-notch", SIZES[size])}
      >
        {indeterminate ? (
          <div className="absolute inset-2 overflow-hidden">
            <div className={cn("h-full w-1/3 animate-shimmer", TONES[tone])} />
          </div>
        ) : (
          <div
            className={cn("absolute inset-2 transition-[width] duration-[var(--duration-slow)] ease-out", TONES[tone])}
            style={{ width: `round(down, calc((100% - 4px) * ${share.toFixed(4)}), 2px)` }}
          />
        )}
      </div>
    </div>
  )
}
