import type { ReactNode } from "react"
import { IconButton } from "@/components/ui/icon-button"
import { Kicker } from "@/components/ui/kicker"
import { cn } from "@/lib/cn"

export interface ScreenHeadingProps {
  /** The way out of the screen, where its arrow goes; none for a screen the bar above reaches. */
  onBack?: () => void
  backLabel?: string
  label: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  className?: string
}

/** The head of a screen: the way back when there is one, the kicker, the title, and what the screen is. */
export const ScreenHeading = ({ onBack, backLabel = "Retour", label, title, subtitle, className }: ScreenHeadingProps) => (
  <div className={cn("flex shrink-0 items-start gap-20 pb-20", className)}>
    {onBack ? <IconButton icon="arrow-left" label={backLabel} onClick={onBack} className="mt-4 shrink-0" /> : null}
    <div className="flex min-w-0 flex-col gap-6">
      <Kicker tone="siege">{label}</Kicker>
      <h1 className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">{title}</h1>
      {subtitle ? <p className="text-md text-text-dim">{subtitle}</p> : null}
    </div>
  </div>
)
