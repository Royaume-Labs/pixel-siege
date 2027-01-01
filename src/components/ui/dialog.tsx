import { useEffect, useMemo, type ReactNode, type RefObject } from "react"
import { Dialog as BaseDialog } from "@base-ui/react/dialog"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"
import { popOverlay, pushOverlay } from "@/hooks/use-escape"

export type DialogSize = "sm" | "md" | "lg" | "xl" | "full"

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: DialogSize
  dismissible?: boolean
  initialFocus?: RefObject<HTMLElement | null> | false
  className?: string
}

const WIDTHS: Record<DialogSize, string> = {
  sm: "max-w-480",
  md: "max-w-640",
  lg: "max-w-880",
  xl: "max-w-1120",
  full: "max-w-[calc(100vw-96*var(--ui-unit))] max-h-[calc(100vh-96*var(--ui-unit))]",
}

/** A window over the interface: open while its caller mounts it. `dismissible` false keeps a choice mandatory. */
export const Dialog = ({ open, onOpenChange, title, description, children, footer, size = "md", dismissible = true, initialFocus, className }: DialogProps) => {
  const overlay = useMemo(() => Symbol("dialog"), [])
  useEffect(() => {
    if (!open) return
    pushOverlay(overlay)
    return () => popOverlay(overlay)
  }, [open, overlay])

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange} disablePointerDismissal={!dismissible}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-[var(--z-dialog)] bg-void/70 backdrop-blur-[2px] transition-opacity duration-[var(--duration)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <BaseDialog.Viewport className="fixed inset-0 z-[calc(var(--z-dialog)+1)] flex items-center justify-center p-24 outline-none">
          <BaseDialog.Popup
            initialFocus={initialFocus}
            className={cn(
              "px-block flex max-h-full w-full flex-col p-32 px-texture-dither [--px-fill:var(--color-plate-strong)] [--px-line:var(--color-line-strong)] [--px-shadow:var(--px-lift)] px-stair",
              "transition-[opacity,translate,scale] duration-[var(--duration)] ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:translate-y-12 data-starting-style:scale-[0.98] data-starting-style:opacity-0",
              WIDTHS[size],
              className,
            )}
          >
            {dismissible ? (
              <BaseDialog.Close
                aria-label="Fermer"
                className="px-block absolute top-16 right-16 z-10 flex size-32 items-center justify-center text-text-dim px-focus [--px-fill:transparent] [--px-line:transparent] px-notch hover:text-text hover:[--px-fill:var(--color-bg-hover)]"
              >
                <PixelIcon name="close" />
              </BaseDialog.Close>
            ) : null}
            {title || description ? (
              <div className="flex flex-col gap-8 pr-40">
                {title ? (
                  <BaseDialog.Title className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">{title}</BaseDialog.Title>
                ) : null}
                {description ? <BaseDialog.Description className="text-md text-text-dim">{description}</BaseDialog.Description> : null}
              </div>
            ) : null}
            {children ? <div className={cn("flex min-h-0 flex-col", title || description ? "mt-24" : "")}>{children}</div> : null}
            {footer ? <div className="mt-32 flex flex-wrap items-center justify-end gap-12">{footer}</div> : null}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
