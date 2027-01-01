import type { ElementType, ReactNode } from "react"
import { Kicker } from "@/components/ui/kicker"
import type { Tone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface HeadingProps {
  kicker?: ReactNode
  kickerTone?: Tone
  title: ReactNode
  subtitle?: ReactNode
  level?: 1 | 2 | 3 | 4 | 5 | 6
  size?: "sm" | "md" | "lg" | "xl" | "hero"
  align?: "start" | "center"
  className?: string
}

const SIZES = { sm: "text-xl", md: "text-2xl", lg: "text-4xl", xl: "text-5xl", hero: "text-6xl" }

/** A title with its kicker over it and its subtitle under: the hierarchy of every page. */
export const Heading = ({ kicker, kickerTone = "siege", title, subtitle, level = 2, size = "lg", align = "start", className }: HeadingProps) => {
  const Title: ElementType = `h${level}`
  return (
    <div className={cn("flex flex-col gap-6", align === "center" && "items-center text-center", className)}>
      {kicker ? <Kicker tone={kickerTone}>{kicker}</Kicker> : null}
      <Title className={cn("font-display leading-none tracking-[var(--track-tight)] text-balance text-text uppercase", SIZES[size])}>{title}</Title>
      {subtitle ? <p className="max-w-prose text-md text-pretty text-text-dim">{subtitle}</p> : null}
    </div>
  )
}
