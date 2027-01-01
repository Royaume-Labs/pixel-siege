import type { ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface ChipProps {
  children: ReactNode
  pressed?: boolean
  onClick?: () => void
  icon?: IconName
  disabled?: boolean
  className?: string
}

/** A filter or a toggle the pointer presses: lit while it holds. */
export const Chip = ({ children, pressed = false, onClick, icon, disabled, className }: ChipProps) => (
  <button
    type="button"
    aria-pressed={pressed}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "px-block flex h-28 items-center gap-6 px-12 text-sm font-semibold text-text-dim px-focus transition-colors [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch hover:text-text hover:[--px-line:var(--color-steel)] aria-pressed:text-text aria-pressed:[--px-fill:var(--color-siege-soft)] aria-pressed:[--px-line:var(--color-siege)]",
      "disabled:cursor-not-allowed disabled:text-text-faint disabled:hover:[--px-line:var(--color-line)]",
      className,
    )}
  >
    {icon ? <PixelIcon name={icon} /> : null}
    {children}
  </button>
)
