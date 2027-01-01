import type { ReactElement } from "react"
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip"
import { cn } from "@/lib/cn"

export interface TooltipProps {
  content: ReactElement | string
  side?: "top" | "bottom" | "left" | "right"
  children: ReactElement
  className?: string
}

export const TooltipProvider = ({ children }: { children: ReactElement }) => <BaseTooltip.Provider delay={350}>{children}</BaseTooltip.Provider>

/** A word on a control the pointer or the keyboard rests on. */
export const Tooltip = ({ content, side = "top", children, className }: TooltipProps) => (
  <BaseTooltip.Root>
    <BaseTooltip.Trigger render={children} />
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner sideOffset={8} side={side} className="z-[var(--z-dialog)] outline-none">
        <BaseTooltip.Popup
          className={cn(
            "px-block max-w-320 px-12 py-8 text-sm leading-tight text-text px-texture-dither [--px-fill:var(--color-plate-strong)] [--px-line:var(--color-steel)] [--px-shadow:var(--px-lift)] px-notch",
            "transition-opacity duration-[var(--duration-fast)] data-ending-style:opacity-0 data-starting-style:opacity-0",
            className,
          )}
        >
          {content}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  </BaseTooltip.Root>
)
