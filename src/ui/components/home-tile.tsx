/*
 * One tile for every home, the card of the shop: it takes the height of its
 * row; its picture has all the room above the title; the title and its
 * description sit under the picture, the content under them, and a button at
 * the very bottom. The places and the gaps are the tokens of the game.
 *
 * A way in is the whole tile (`button` alone). A tile that is a way in AND
 * carries a button gets both: the way in wraps the picture and the title, and
 * the button is its sibling, never a button inside a button.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { classNames } from "@/ui/components/class-names"
import { Panel, type PanelProps } from "@/ui/components/panel"

export interface HomeTileProps extends Omit<PanelProps, "as" | "title" | "className"> {
  title: string
  description: ReactNode
  /** Said in a tag at the top right of the tile. */
  tag?: string
  /** The picture, drawn over all the room above the title. */
  stage?: ReactNode
  /** What the tile holds under its description. */
  children?: ReactNode
  /** What the picture and the title open. */
  button?: ButtonHTMLAttributes<HTMLButtonElement>
  /** The button of the tile, at its bottom, full width. */
  action?: ReactNode
  as?: PanelProps["as"]
  className?: string
}

export const HomeTile = ({ title, description, tag, stage, children, button, action, as, className, ...rest }: HomeTileProps) => {
  const shown = (
    <>
      {stage && <span className="ui-home-tile__stage">{stage}</span>}
      <span className="ui-home-tile__head">
        <span className="ui-home-tile__title">{title}</span>
        <span className="ui-home-tile__description">{description}</span>
      </span>
    </>
  )
  const classes = classNames("ui-home-tile", button && !action && "ui-home-tile--way", className)
  const restTag = tag && <span className="ui-button__tag ui-home-tile__tag">{tag}</span>

  // The whole tile is the way in: no button of its own to be nested in it.
  if (button && !action) {
    return (
      <Panel as="button" type="button" className={classes} {...rest} {...button}>
        {restTag}
        {shown}
      </Panel>
    )
  }

  return (
    <Panel as={as ?? "div"} className={classes} {...rest}>
      {restTag}
      {button ? (
        <button type="button" className="ui-home-tile__way" {...button}>
          {shown}
        </button>
      ) : (
        shown
      )}
      {children && <div className="ui-home-tile__content">{children}</div>}
      {action && <div className="ui-home-tile__action">{action}</div>}
    </Panel>
  )
}
