import type { ReactNode } from "react"
import { Button, type ButtonProps } from "@/components/ui/button"
import { cn } from "@/lib/cn"

export interface IconButtonProps extends Omit<ButtonProps, "children" | "icon" | "iconRight" | "block" | "size"> {
  icon: ButtonProps["icon"]
  label: string
  size?: "sm" | "md"
  badge?: ReactNode
}

/** A button that says its action by an icon alone: a square, the same everywhere; the action stays written for whoever cannot see it. */
export const IconButton = ({ icon, label, size = "md", variant = "ghost", badge, className, ...rest }: IconButtonProps) => (
  <Button variant={variant} size="sm" icon={icon} aria-label={label} className={cn("shrink-0", size === "sm" ? "h-32 w-32" : "h-36 w-36", className)} {...rest}>
    {badge ? <span className="absolute inset-0">{badge}</span> : null}
  </Button>
)
