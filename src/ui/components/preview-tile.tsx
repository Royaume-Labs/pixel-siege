/*
 * A way into a shop: a picture drawn behind its title, the whole tile one
 * button. Dimmed, and tagged, when what it opens is still to come.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface PreviewTileProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  title: string
  subtitle: string
  /** Said in a tag at the top of the tile. */
  tag?: string
  /** The picture, a canvas the game draws on. */
  children?: ReactNode
}

export function PreviewTile({ title, subtitle, tag, children, ...rest }: PreviewTileProps) {
  return (
    <button type="button" className="ui-preview-tile" {...rest}>
      <span className="ui-preview-tile__stage" aria-hidden="true">
        {children}
      </span>
      {tag && <span className="ui-button__tag ui-preview-tile__tag">{tag}</span>}
      <span className="ui-preview-tile__text">
        <span className="ui-preview-tile__title">{title}</span>
        <span className="ui-preview-tile__subtitle">{subtitle}</span>
      </span>
    </button>
  )
}
