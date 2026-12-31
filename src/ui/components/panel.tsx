import type { ButtonHTMLAttributes, ElementType } from "react"
import { classNames } from "@/ui/components/class-names"

/** Button attributes cover those of every element a panel is drawn as. */
export type PanelProps = ButtonHTMLAttributes<HTMLElement> & { as?: ElementType }

/**
 * The HUD pixel frame. `as` picks the element; other props are passed to it.
 */
export const Panel = ({ as: Element = "div", className, ...rest }: PanelProps) => {
  return <Element className={classNames("ui-panel", className)} {...rest} />
}
