import type { HTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface HudFrameProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

/** A block of the HUD: the translucent plate the interface floats on, cut to the pixel corner; the scene shows through. */
export const HudFrame = ({ children, className, ...rest }: HudFrameProps) => (
  <div className={cn("px-block [--px-fill:var(--color-plate)] [--px-line:var(--color-line-strong)] px-notch", className)} {...rest}>
    {children}
  </div>
)
