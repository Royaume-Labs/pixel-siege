import { useEscape } from '../hooks/use-escape.js'
import { Button } from './button.jsx'
import { classNames } from './class-names.js'
import { Heading } from './heading.jsx'
import { Screen } from './screen.jsx'

/**
 * A titled page reached from a menu: content, then RETOUR. Escape goes back.
 *
 * @param {{
 *   title: string,
 *   subtitle: string,
 *   veil?: 'menu' | 'blur' | 'dim',
 *   wide?: boolean,
 *   onBack: () => void,
 *   children: React.ReactNode,
 * }} props
 */
export function PageScreen({ title, subtitle, veil, wide, onBack, children }) {
  useEscape(onBack)

  return (
    <Screen
      label={title}
      veil={veil}
      hints={[{ keys: 'Échap', label: 'Retour' }]}
    >
      <div className={classNames('ui-page', wide && 'ui-page--wide')}>
        <Heading level={1} title={title} subtitle={subtitle} />
        {children}
        <Button autoFocus className="ui-page__back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}
