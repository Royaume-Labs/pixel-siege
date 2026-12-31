import type { ReactNode } from "react"
import { classNames } from "@/ui/components/class-names"

export type ScreenVeil = "menu" | "blur" | "dim" | "solid"

export interface KeyHint {
  keys: string
  label: string
}

export interface ScreenProps {
  label: string
  hints?: KeyHint[]
  veil?: ScreenVeil
  className?: string
  children: ReactNode
}

/**
 * Full-screen game view: a content area and a bottom bar of key hints.
 *
 * `label` is the French accessible name. `veil` is what covers the
 *   canvas behind: the menu backdrop, or a blurred or dimmed run.
 */
export const Screen = ({ label, hints = [], veil = "menu", className, children }: ScreenProps) => {
  return (
    <main className={classNames("ui-screen", veil !== "menu" && `ui-screen--${veil}`, className)} aria-label={label}>
      <div className="ui-screen__body">{children}</div>
      <footer className="ui-screen__hints">
        {hints.map((hint) => (
          <span key={hint.keys}>
            <kbd className="ui-kbd">{hint.keys}</kbd> {hint.label}
          </span>
        ))}
      </footer>
    </main>
  )
}
