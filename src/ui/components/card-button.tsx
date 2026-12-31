import { classNames } from "@/ui/components/class-names"
import { Panel, type PanelProps } from "@/ui/components/panel"

export type CardButtonProps = Omit<PanelProps, "as" | "title"> & {
  title: React.ReactNode
  description: React.ReactNode
}

/**
 * Clickable card with a title and a description, for one-shot picks such as
 * mods. Place cards in a `<div className="ui-card-grid">`.
 *
 * Other props go to the native `<button>`; `className` is added to `ui-card`.
 */
export const CardButton = ({ title, description, className, ...rest }: CardButtonProps) => {
  return (
    <Panel as="button" type="button" className={classNames("ui-card", className)} {...rest}>
      <span className="ui-card__title">{title}</span>
      <span className="ui-card__description">{description}</span>
    </Panel>
  )
}
