import type { ReactNode } from "react"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/cn"

export interface KeyHint {
  keys: readonly string[]
  label: string
}

export interface KeyHintsBarProps {
  hints: readonly KeyHint[]
  right?: ReactNode
  className?: string
}

/** The legend of the keys along the bottom edge, as a console menu shows its buttons. */
export const KeyHintsBar = ({ hints, right, className }: KeyHintsBarProps) => (
  <footer
    className={cn("relative z-(--z-bar) flex h-40 items-center justify-between gap-24 border-t-2 border-line bg-bg/80 px-24 backdrop-blur-sm", className)}
  >
    <ul className="flex items-center gap-24">
      {hints.map((hint) => (
        <li key={hint.label} className="flex items-center gap-8 text-xs text-text-dim">
          <span className="flex items-center gap-4">
            {hint.keys.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </span>
          {hint.label}
        </li>
      ))}
    </ul>
    {right ? <div className="flex items-center gap-16 font-mono text-xs text-text-faint">{right}</div> : null}
  </footer>
)
