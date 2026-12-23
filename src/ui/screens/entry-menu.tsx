import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { MenuList } from '../components/menu-list.tsx'
import { Panel } from '../components/panel.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'

/**
 * A screen made of large menu entries on the left and the briefing of the
 * focused one on the right. Entries without `onSelect` are still to come:
 * disabled and tagged.
 *
 * @param {{
 *   label: string,
 *   title: React.ReactNode,
 *   subtitle: string,
 *   level?: 1 | 2,
 *   entries: { label: string, brief?: string, onSelect?: () => void }[],
 *   onBack?: () => void,
 *   veil?: 'menu' | 'blur' | 'dim',
 *   hints?: { keys: string, label: string }[],
 *   children?: React.ReactNode,
 * }} props
 */
export function EntryMenu({
  label,
  title,
  subtitle,
  level,
  entries,
  onBack,
  veil,
  hints = [],
  children,
}: {
    label: string
    title: React.ReactNode
    subtitle: string
    level?: 1 | 2
    entries: { label: string; brief?: string; onSelect?: () => void }[]
    onBack?: () => void
    veil?: 'menu' | 'blur' | 'dim'
    hints?: { keys: string; label: string }[]
    children?: React.ReactNode
  }) {
  const [focused, setFocused] = useState(entries[0].label)
  const columnRef = useRef(null)
  const current = entries.find((entry) => entry.label === focused)

  useEffect(
    () => columnRef.current.querySelector('button:not(:disabled)').focus(),
    [],
  )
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
              onMouseEnter={(event: { currentTarget: { focus: () => any } }) => event.currentTarget.focus()}
            >
              {entry.label}
              {!entry.onSelect && (
                <span className="ui-button__tag">Bientôt</span>
              )}
            </Button>
          ))}
          {onBack && (
            <Button variant="nav" onClick={onBack}>
              RETOUR
            </Button>
          )}
        </MenuList>
      </div>
      <Panel className="menu-screen__brief">
        <h2 className="menu-screen__brief-title">{current.label}</h2>
        <p>{current.brief}</p>
      </Panel>
      {children}
    </Screen>
  )
}
