import { useEffect, useRef } from 'react'
import { useEscape } from '../hooks/use-escape.ts'
import { Button } from './button.tsx'
import { classNames } from './class-names.ts'
import { Heading } from './heading.tsx'
import { Screen, type ScreenVeil } from './screen.tsx'

export interface PageScreenProps {
  title: string
  subtitle: string
  veil?: ScreenVeil
  wide?: boolean
  /** Takes the whole width of the screen. */
  full?: boolean
  onBack: () => void
  children: React.ReactNode
}

/**
 * A titled page reached from a menu: content, then RETOUR. Escape goes back.
 */
export function PageScreen({
  title,
  subtitle,
  veil,
  wide,
  full,
  onBack,
  children,
}: PageScreenProps) {
  useEscape(onBack)
  // Focused without scrolling: a long page opens at its top.
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => back.current?.focus({ preventScroll: true }), [])

  return (
    <Screen
      label={title}
      veil={veil}
      hints={[{ keys: 'Échap', label: 'Retour' }]}
    >
      <div
        className={classNames(
          'ui-page',
          wide && 'ui-page--wide',
          full && 'ui-page--full',
        )}
      >
        <Heading level={1} title={title} subtitle={subtitle} />
        {children}
        <Button ref={back} className="ui-page__back ui-back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}
