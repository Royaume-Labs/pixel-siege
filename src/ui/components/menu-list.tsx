import { Children, isValidElement, type KeyboardEvent } from 'react'

const STEPS: Readonly<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 }

// Arrow keys move between the enabled actions and wrap around.
function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
  const step = STEPS[event.key]
  if (!step) return

  const buttons = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
      'button:not(:disabled)',
    ),
  ]
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
  event.preventDefault()
  buttons.at((index + step) % buttons.length)?.focus()
}

export interface MenuListProps {
  label?: string
  children: React.ReactNode
}

/**
 * Vertical stack of full-width actions, one list item per child.
 */
export function MenuList({ label, children }: MenuListProps) {
  return (
    <ul className="ui-menu" aria-label={label} onKeyDown={handleKeyDown}>
      {Children.toArray(children).map((child) => (
        <li key={isValidElement(child) ? child.key : undefined}>{child}</li>
      ))}
    </ul>
  )
}
