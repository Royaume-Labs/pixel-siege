import { classNames } from './class-names.js'

/**
 * Full-screen game view: a content area and a bottom bar of key hints.
 *
 * @param {{
 *   label: string,
 *   hints?: { keys: string, label: string }[],
 *   className?: string,
 *   children: React.ReactNode,
 * }} props `label` is the French accessible name.
 */
export function Screen({ label, hints = [], className, children }) {
  return (
    <main className={classNames('ui-screen', className)} aria-label={label}>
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
