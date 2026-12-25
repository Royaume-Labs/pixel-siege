import type { PickedMod } from './inventory-screen.tsx'
import { useEffect, useRef } from 'react'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'

export interface ModsScreenProps {
  mods: readonly (PickedMod & { col: string })[]
  multiplayer?: boolean
  onPick: (id: string) => void
}

/**
 * Pick one mod between two waves, in the middle of the dimmed run. Solo freezes
 * the game, so the run is also blurred.
 */
export function ModsScreen({
  mods,
  multiplayer = false,
  onPick,
}: ModsScreenProps) {
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => gridRef.current!.querySelector('button')!.focus(), [])

  return (
    <Screen
      label="Choix du mod"
      veil={multiplayer ? 'dim' : 'blur'}
      className="ui-screen--centered bonus"
      hints={[
        { keys: 'Tab', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Choisir' },
      ]}
    >
      <Heading
        level={1}
        title="VAGUE TERMINÉE"
        subtitle="Choisissez votre prochain bonus"
      />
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
