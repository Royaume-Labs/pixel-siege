import { Panel } from './panel.tsx'

/**
 * Clickable card with a title and a description, for one-shot picks such as
 * mods. Place cards in a `<div className="ui-card-grid">`.
 *
 * @param {{ title: string, description: string }} props Other props go to the
 *   native `<button>`.
 */
export function CardButton({ title, description, ...rest }: { title: string; description: string }) {
  return (
    <Panel as="button" type="button" className="ui-card" {...rest}>
      <span className="ui-card__title">{title}</span>
      <span className="ui-card__description">{description}</span>
    </Panel>
  )
}
