import { useEffect, useEffectEvent, type CSSProperties } from 'react'
import type { DiscoveredZombie } from '../screens/bestiary-types.ts'
import { useKey } from '../hooks/use-key.ts'
import { Button } from './button.tsx'
import { Panel } from './panel.tsx'
import { ZombiePortrait } from './zombie-portrait.tsx'

export interface DiscoveryPopupProps {
  zombie: DiscoveredZombie
  /** Name of the key that opens the sheet, absent on a touch screen. */
  keyName?: string
  onOpen: () => void
  onClose: () => void
}

/** Time the card stays up when nothing is done about it. */
const SHOWN_MS = 9000

const DISCOVERY_KEYS = ['KeyI']

/**
 * A variant met for the first time. It does not stop the game: it sits on the
 * side and leaves by itself.
 */
export function DiscoveryPopup({
  zombie,
  keyName,
  onOpen,
  onClose,
}: DiscoveryPopupProps) {
  useKey(DISCOVERY_KEYS, onOpen)
  // HUD updates hand a new `onClose` all the time: the timer must not restart.
  const leave = useEffectEvent(onClose)
  useEffect(() => {
    const timer = window.setTimeout(() => leave(), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <Panel
      className="discovery"
      role="status"
      style={{ '--rarity': zombie.color } as CSSProperties}
    >
      <strong className="discovery__title">
        NOUVELLE VARIANTE DÉBLOQUÉE !
      </strong>
      <ZombiePortrait image={zombie.image} name={zombie.name} turning />
      <span className="bestiary__name">{zombie.name}</span>
      <span className="bestiary__rarity">{zombie.rarity}</span>
      <p>{zombie.description}</p>
      <Button onClick={onOpen}>
        Découvrir dans le bestiaire{keyName ? ` (${keyName})` : ''}
      </Button>
      <Button onClick={onClose}>Fermer</Button>
    </Panel>
  )
}
