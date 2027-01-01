import type { ElementType, ReactNode } from "react"
import { TONE_TEXT, type Tone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface KickerProps {
  children: ReactNode
  tone?: Tone
  as?: ElementType
  mark?: boolean
  className?: string
}

/** The small pixel label over a title: what a section is, said in a few words. */
export const Kicker = ({ children, tone = "dim", as: Tag = "p", mark = true, className }: KickerProps) => (
  <Tag className={cn("flex items-center gap-6 font-pixel text-2xs leading-none tracking-[var(--track-wide)] uppercase", TONE_TEXT[tone], className)}>
    {mark ? <span aria-hidden className="size-[calc(6*var(--ui-unit))] shrink-0 bg-current" /> : null}
    {children}
  </Tag>
)
