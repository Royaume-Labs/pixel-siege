import type { ReactNode } from "react"
import { Heading } from "@/components/ui/heading"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"

export interface KitSectionProps {
  title: string
  subtitle?: string
  children: ReactNode
  columns?: 1 | 2 | 3 | 4
  className?: string
}

/** A page of the kit: what a family of components looks like, every state side by side. */
export const KitSection = ({ title, subtitle, children, columns = 1, className }: KitSectionProps) => (
  <Panel variant="raised" padding="lg" className={cn("flex flex-col gap-24", className)}>
    <Heading level={2} size="md" title={title} subtitle={subtitle} />
    <div className={cn("grid gap-24", columns === 1 ? "grid-cols-1" : columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-3" : "grid-cols-4")}>
      {children}
    </div>
  </Panel>
)

export interface KitRowProps {
  label: string
  children: ReactNode
  className?: string
}

export const KitRow = ({ label, children, className }: KitRowProps) => (
  <div className={cn("flex flex-col gap-12", className)}>
    <span className="font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">{label}</span>
    <div className="flex flex-wrap items-center gap-12">{children}</div>
  </div>
)
