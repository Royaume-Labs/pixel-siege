import { useEffect, useRef } from 'react'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'

/**
 * Pick one mod between two waves, in the middle of the dimmed run. Solo freezes
 * the game, so the run is also blurred.
 *
 * @param {{
 *   mods: { id: string, name: string, desc: string, col: string }[],
 *   multiplayer?: boolean,
 *   onPick: (id: string) => void,
 * }} props
 */
export function ModsScreen({ mods, multiplayer = false, onPick }: {
    mods: { id: string; name: string; desc: string; col: string }[]
    multiplayer?: boolean
    onPick: (id: string) => void
  }) {
  const gridRef = useRef(null)

  useEffect(() => gridRef.current.querySelector('button').focus(), [])

  return (
    <Screen
      label="Choix du mod"
      veil={multiplayer ? 'dim' : 'blur'}
      className="ui-screen--centered"
      hints={[
        { keys: 'Tab', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Choisir' },
      ]}
    >
      <Heading level={1} title="VAGUE TERMINÉE" subtitle="Choisissez un mod" />
      <div className="ui-card-grid ui-card-grid--picks" ref={gridRef}>
        {mods.map((mod) => (
          <CardButton
            key={mod.id}
            title={mod.name}
            description={mod.desc}
            style={{ borderTopColor: mod.col }}
            onClick={() => onPick(mod.id)}
          />
        ))}
      </div>
    </Screen>
  )
}
