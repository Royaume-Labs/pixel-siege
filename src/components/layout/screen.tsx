import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface ScreenProps {
  label: string
  children: ReactNode
  className?: string
  padding?: "none" | "page"
}

/** The frame of a screen: what a page fills inside the shell, named for whoever cannot see it. */
export const Screen = ({ label, children, className, padding = "page" }: ScreenProps) => (
  <main aria-label={label} className={cn("relative z-(--z-content) flex min-h-0 flex-1 flex-col", padding === "page" && "px-32 pt-24 pb-16", className)}>
    {children}
  </main>
)
