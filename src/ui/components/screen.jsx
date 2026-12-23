import { classNames } from './class-names.js'
import { Panel } from './panel.jsx'

/**
 * Full-screen view: dimmed backdrop and a centred card.
 *
 * @param {{ label: string, className?: string, children: React.ReactNode }} props
 *   `label` is the French accessible name.
 */
export function Screen({ label, className, children }) {
  return (
    <main className={classNames('ui-screen', className)} aria-label={label}>
      <Panel className="ui-screen__card">{children}</Panel>
    </main>
  )
}
