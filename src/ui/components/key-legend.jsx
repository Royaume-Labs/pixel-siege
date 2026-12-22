/**
 * Keyboard shortcut legend on the right edge.
 *
 * @param {{ entries: { key: string, label: string }[] }} props
 */
export function KeyLegend({ entries }) {
  return (
    <ul className="key-legend" aria-label="Raccourcis clavier">
      {entries.map((entry) => (
        <li key={entry.key} className="key-legend__entry">
          <kbd className="key-legend__key">{entry.key}</kbd>
          <span>{entry.label}</span>
        </li>
      ))}
    </ul>
  )
}
