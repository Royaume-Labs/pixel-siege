import type { ReactNode } from 'react'
import { Panel, type PanelProps } from '@/ui/components/panel'

export type CardButtonProps = Omit<PanelProps, 'as' | 'title'> & {
  title: ReactNode
  description: ReactNode
}

/**
 * Clickable card with a title and a description, for one-shot picks such as
 * mods. Place cards in a `<div className="ui-card-grid">`.
 *
 * Other props go to the
 *   native `<button>`.
 */
export function CardButton({ title, description, ...rest }: CardButtonProps) {
  return (
    <Panel as="button" type="button" className="ui-card" {...rest}>
      <span className="ui-card__title">{title}</span>
      <span className="ui-card__description">{description}</span>
    </Panel>
  )
}
