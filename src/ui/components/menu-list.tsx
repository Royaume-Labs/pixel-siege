import { Children } from 'react'

const STEPS = { ArrowUp: -1, ArrowDown: 1 }

// Arrow keys move between the enabled actions and wrap around.
function handleKeyDown(event: { key: string | number; currentTarget: { querySelectorAll: (arg0: string) => any }; preventDefault: () => void }) {
  const step = STEPS[event.key]
  if (!step) return

  const buttons = [
    ...event.currentTarget.querySelectorAll('button:not(:disabled)'),
  ]
  const index = buttons.indexOf(document.activeElement)
  event.preventDefault()
  buttons.at((index + step) % buttons.length)?.focus()
}

/**
 * Vertical stack of full-width actions, one list item per child.
 *
 * @param {{ label?: string, children: React.ReactNode }} props
 */
export function MenuList({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <ul className="ui-menu" aria-label={label} onKeyDown={handleKeyDown}>
      {Children.toArray(children).map((child) => (
        <li key={child.key}>{child}</li>
      ))}
    </ul>
  )
}
