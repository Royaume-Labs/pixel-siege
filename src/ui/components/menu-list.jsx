import { Children } from 'react'

/**
 * Vertical stack of full-width actions, one list item per child.
 *
 * @param {{ label?: string, children: React.ReactNode }} props
 */
export function MenuList({ label, children }) {
  return (
    <ul className="ui-menu" aria-label={label}>
      {Children.toArray(children).map((child) => (
        <li key={child.key}>{child}</li>
      ))}
    </ul>
  )
}
