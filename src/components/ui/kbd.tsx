import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface KbdProps {
  children: ReactNode
  className?: string
}

/** A key as the keyboard prints it: a square cap, never a key written in a sentence. */
export const Kbd = ({ children, className }: KbdProps) => (
  <kbd
    className={cn(
      "inline-flex h-20 min-w-20 items-center justify-center border-2 border-line-strong bg-bg-overlay px-6 font-mono text-xs leading-none whitespace-nowrap text-text shadow-[0_2px_0_var(--color-void)]",
      className,
    )}
  >
    {children}
  </kbd>
)
