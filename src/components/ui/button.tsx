import type { ComponentPropsWithRef, ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/cn"

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet"
export type ButtonSize = "sm" | "md" | "lg"

export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: IconName
  iconRight?: IconName
  loading?: boolean
  block?: boolean
  children?: ReactNode
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: cn(
    "px-block px-notch px-pressable px-focus text-text-on-siege",
    "[--px-fill:var(--color-siege)] [--px-line:var(--color-siege-bright)]",
    "hover:[--px-fill:var(--color-siege-bright)]",
    "disabled:[--px-fill:var(--color-bg-overlay)] disabled:[--px-line:var(--color-line)] disabled:text-text-faint",
  ),
  secondary: cn(
    "px-block px-notch px-pressable px-focus text-text",
    "[--px-fill:var(--color-bg-raised)] [--px-line:var(--color-steel)]",
    "hover:[--px-fill:var(--color-bg-hover)] hover:[--px-line:var(--color-steel-bright)]",
    "disabled:[--px-fill:var(--color-bg)] disabled:[--px-line:var(--color-line)] disabled:text-text-faint",
  ),
  ghost: cn(
    "px-block px-notch px-pressable px-focus text-text-dim",
    "[--px-fill:transparent] [--px-line:transparent]",
    "hover:[--px-fill:var(--color-steel-soft)] hover:text-text",
    "disabled:text-text-faint",
  ),
  danger: cn(
    "px-block px-notch px-pressable px-focus text-danger",
    "[--px-fill:var(--color-bg-raised)] [--px-line:var(--color-danger)]",
    "hover:[--px-fill:var(--color-danger-soft)] hover:text-text",
    "disabled:[--px-line:var(--color-line)] disabled:text-text-faint",
  ),
  quiet: cn(
    "relative text-text-dim hover:text-text",
    "after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-siege after:scale-x-0 after:origin-left after:transition-transform after:duration-[var(--duration-fast)] hover:after:scale-x-100",
    "disabled:text-text-faint disabled:hover:text-text-faint disabled:after:scale-x-0",
  ),
}

const SIZES: Record<
  ButtonSize,
  {
    button: string
    inner: string
  }
> = {
  sm: { button: "h-32", inner: "gap-6 px-12 text-sm" },
  md: { button: "h-44", inner: "gap-8 px-16 text-lg" },
  lg: { button: "h-60", inner: "gap-10 px-24 text-2xl" },
}

export const Button = ({
  variant = "secondary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) => {
  const { button, inner } = SIZES[size]
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "group relative inline-flex items-center justify-center font-display leading-none tracking-[var(--track)] whitespace-nowrap uppercase select-none",
        button,
        VARIANTS[variant],
        block && "flex w-full",
        "disabled:cursor-not-allowed",
        className,
      )}
      {...rest}
    >
      <span className={cn("relative z-10 inline-flex items-center justify-center", inner)}>
        {loading ? <Spinner label="" /> : icon ? <PixelIcon name={icon} className="opacity-80" /> : null}
        {children}
        {iconRight ? <PixelIcon name={iconRight} className="opacity-80" /> : null}
      </span>
    </button>
  )
}
