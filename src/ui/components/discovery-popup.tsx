import { useEffect, useEffectEvent, type CSSProperties } from 'react'
import type { DiscoveredZombie } from '../screens/bestiary-types.ts'
import { useKey } from '../hooks/use-key.ts'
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
const SHOWN_MS = 5000

const DISCOVERY_KEYS = ['KeyI']

/**
 * A variant met for the first time. A small banner under the compass: it does not stop
 * the game and leaves by itself.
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
      <button type="button" className="discovery__open" onClick={onOpen}>
        <ZombiePortrait image={zombie.image} name={zombie.name} turning />
        <span>
          <strong className="discovery__title">Nouvelle variante</strong>
          <span className="bestiary__name">{zombie.name}</span>
          <span className="bestiary__rarity">
            {zombie.rarity}
            {keyName ? ` · ${keyName} : bestiaire` : ''}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="discovery__close"
        aria-label="Fermer"
        onClick={onClose}
      >
        ×
      </button>
    </Panel>
  )
}
