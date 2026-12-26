import { useEffect, useRef } from 'react'
import type { HudUpdate } from '../../shared/types/hud.ts'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { RoyIcon } from '../components/roy-icon.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { formatNumber } from './hud-format.ts'

export interface ShopScreenProps {
  /** Offers of a weapon machine, `null` at another machine. */
  order: HudUpdate['order']
  /** Weapons of an upgrade machine, `null` at another machine. */
  upgrade: HudUpdate['upgrade']
  /** `null` while the ROY balance is unknown. */
  credits: number | null
  multiplayer?: boolean
  onBuy: (index: number) => void
  onUpgrade: (slot: number) => void
  onClose: () => void
}

const plural = (count: number) => (count > 1 ? 's' : '')

/** What an open weapon or upgrade machine sells. */
export function ShopScreen({
  order,
  upgrade,
  credits,
  multiplayer = false,
  onBuy,
  onUpgrade,
  onClose,
}: ShopScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEscape(onClose)
  useEffect(() => rootRef.current!.querySelector('button')!.focus(), [])

  const balance = `${credits === null ? '—' : formatNumber(credits)} ROY`
  const short = (price: number) => credits !== null && credits < price
  const title = order ? 'COMMANDE PAR DRONE' : 'AMÉLIORATION D’ARMES'
  const cards = order
    ? order.offers.map((offer, index) => ({
        ...offer,
        key: index,
        off: offer.taken || order.left <= 0 || short(offer.price),
        sold: offer.taken ? 'COMMANDÉ' : null,
        pick: () => onBuy(index),
      }))
    : upgrade!.weapons.map((weapon) => ({
        ...weapon,
        key: weapon.slot,
        price: weapon.price ?? 0,
        off: weapon.price === null || upgrade!.left <= 0 || short(weapon.price),
        sold: weapon.price === null ? 'MAX' : null,
        pick: () => onUpgrade(weapon.slot),
      }))
  let subtitle = balance
  if (order) {
    subtitle =
      order.offers.length === 0
        ? `Prochaine commande à la vague ${order.opensAt}`
        : `${balance} · ${order.left} achat${plural(order.left)} possible${plural(order.left)}`
  } else if (cards.length === 0) {
    subtitle = `Prochaine amélioration à la vague ${upgrade!.opensAt}`
  } else {
    subtitle = `${balance} · ${upgrade!.left} amélioration${plural(upgrade!.left)} possible${plural(upgrade!.left)}`
  }

  return (
    <Screen
      label={title}
      veil={multiplayer ? 'dim' : 'blur'}
      className="ui-screen--centered"
      hints={[
        { keys: 'Tab', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Acheter' },
        { keys: 'Échap', label: 'Fermer' },
      ]}
    >
      <Heading level={1} title={title} subtitle={subtitle} />
      <div ref={rootRef} className="ui-shop">
        <div className="ui-card-grid ui-card-grid--picks">
          {cards.map(
            ({ key, label, image, detail, price, off, sold, pick }) => (
              <CardButton
                key={key}
                title={
                  <>
                    <img className="ui-shop__preview" src={image} alt="" />
                    {label}
                  </>
                }
                description={
                  <>
                    {detail}
                    <span className="ui-shop__price">
                      {sold ?? (
                        <>
                          {price === 0 ? (
                            'GRATUIT'
                          ) : (
                            <>
                              <RoyIcon />
                              {formatNumber(price)} ROY
                            </>
                          )}
                        </>
                      )}
                    </span>
                  </>
                }
                disabled={off}
                onClick={pick}
              />
            ),
          )}
        </div>
        <Button onClick={onClose}>Fermer</Button>
      </div>
    </Screen>
  )
}
