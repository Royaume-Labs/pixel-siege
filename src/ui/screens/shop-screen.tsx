import { useEffect, useRef } from 'react'
import type { HudUpdate } from '../../shared/types/hud.ts'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { formatNumber } from './hud-format.ts'

export type ShopScreenProps = NonNullable<HudUpdate['order']> & {
  /** `null` while the ROY balance is unknown. */
  credits: number | null
  roy?: boolean
  multiplayer?: boolean
  onBuy: (index: number) => void
  onClose: () => void
}

/** What an open weapon machine offers, delivered by drone. */
export function ShopScreen({
  offers,
  left,
  opensAt,
  credits,
  roy = false,
  multiplayer = false,
  onBuy,
  onClose,
}: ShopScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEscape(onClose)
  useEffect(() => rootRef.current!.querySelector('button')!.focus(), [])

  const unit = roy ? 'ROY' : 'crédits'
  const balance = credits === null ? '—' : formatNumber(credits)
  const subtitle =
    offers.length === 0
      ? `Prochaine commande à la vague ${opensAt}`
      : `${balance} ${unit} · ${left} achat${left > 1 ? 's' : ''} possible${left > 1 ? 's' : ''}`

  return (
    <Screen
      label="Commande par drone"
      veil={multiplayer ? 'dim' : 'blur'}
      className="ui-screen--centered"
      hints={[
        { keys: 'Tab', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Acheter' },
        { keys: 'Échap', label: 'Fermer' },
      ]}
    >
      <Heading level={1} title="COMMANDE PAR DRONE" subtitle={subtitle} />
      <div ref={rootRef} className="ui-shop">
        <div className="ui-card-grid ui-card-grid--picks">
          {offers.map(({ label, detail, price, taken }, index) => (
            <CardButton
              key={index}
              title={label}
              description={`${detail} · ${taken ? 'COMMANDÉ' : `${formatNumber(price)} ${unit}`}`}
              disabled={
                taken || left <= 0 || (credits !== null && credits < price)
              }
              onClick={() => onBuy(index)}
            />
          ))}
        </div>
        <Button onClick={onClose}>Fermer</Button>
      </div>
    </Screen>
  )
}
