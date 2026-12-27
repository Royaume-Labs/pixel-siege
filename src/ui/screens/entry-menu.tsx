import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { MenuList } from '../components/menu-list.tsx'
import { Screen, type KeyHint, type ScreenVeil } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'

export interface MenuEntry {
  label: string
  brief?: string
  onSelect?: () => void
}

export interface EntryMenuProps {
  label: string
  title: ReactNode
  subtitle?: string
  level?: 1 | 2
  entries: MenuEntry[]
  /** What the chapter is, told under the entries of the home. */
  intel?: ReactNode
  onBack?: () => void
  veil?: ScreenVeil
  hints?: KeyHint[]
  children?: ReactNode
}

/**
 * A screen made of large numbered entries on the left and the briefing of
 * the focused one on the right. Entries without `onSelect` are still to
 * come: disabled and tagged.
 */
export function EntryMenu({ label, title, subtitle, level, entries, intel, onBack, veil, hints = [], children }: EntryMenuProps) {
  const [focused, setFocused] = useState(entries[0]?.label)
  const columnRef = useRef<HTMLDivElement>(null)
  const current = entries.find((entry) => entry.label === focused)

  useEffect(() => columnRef.current!.querySelector<HTMLButtonElement>('button:not(:disabled)')!.focus(), [])
  useEscape(onBack)

  return (
    <Screen
      label={label}
      className="menu-screen"
      veil={veil}
      hints={[
        { keys: '↑ ↓', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Sélectionner' },
        ...(onBack ? [{ keys: 'Échap', label: 'Retour' }] : []),
        ...hints,
      ]}
    >
      <div className="menu-screen__column" ref={columnRef}>
        <Heading level={level} title={title} subtitle={subtitle} />
        <MenuList label={label}>
          {entries.map((entry) => (
            <Button
              key={entry.label}
              variant="nav"
              // Lit even before the window has focus, when `:focus` does not
              // match yet.
              data-active={focused === entry.label}
              disabled={!entry.onSelect}
              onClick={entry.onSelect}
              onFocus={() => setFocused(entry.label)}
              onMouseEnter={(event) => event.currentTarget.focus()}
            >
              {entry.label}
              {!entry.onSelect && <span className="ui-button__tag">Bientôt</span>}
            </Button>
          ))}
          {onBack && (
            <Button variant="nav" className="ui-back" onClick={onBack}>
              RETOUR
            </Button>
          )}
        </MenuList>
      </div>
      <aside className="menu-screen__brief ui-panel" aria-label="Briefing">
        <p className="ui-heading__kicker">Briefing</p>
        <h2 className="menu-screen__brief-title">{current?.label}</h2>
        {current?.brief && <p>{current.brief}</p>}
      </aside>
      {intel && <div className="menu-screen__intel">{intel}</div>}
      {children}
    </Screen>
  )
}
