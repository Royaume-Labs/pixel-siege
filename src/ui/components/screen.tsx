import { classNames } from './class-names.ts'

/**
 * Full-screen game view: a content area and a bottom bar of key hints.
 *
 * @param {{
 *   label: string,
 *   hints?: { keys: string, label: string }[],
 *   veil?: 'menu' | 'blur' | 'dim',
 *   className?: string,
 *   children: React.ReactNode,
 * }} props `label` is the French accessible name. `veil` is what covers the
 *   canvas behind: the menu backdrop, or a blurred or dimmed run.
 */
export function Screen({
  label,
  hints = [],
  veil = 'menu',
  className,
  children,
}: {
    label: string
    hints?: { keys: string; label: string }[]
    veil?: 'menu' | 'blur' | 'dim'
    className?: string
    children: React.ReactNode
  }) {
  return (
    <main
      className={classNames(
        'ui-screen',
        veil !== 'menu' && `ui-screen--${veil}`,
        className,
      )}
      aria-label={label}
    >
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
