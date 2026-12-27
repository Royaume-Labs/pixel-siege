import type { HudUpdate } from '../../shared/types/hud.ts'
import { Button } from './button.tsx'
import { Heading } from './heading.tsx'
import { Panel } from './panel.tsx'
import { RoyIcon } from './roy-icon.tsx'
import { Screen } from './screen.tsx'

export interface SecondChanceOfferProps {
  offer: NonNullable<HudUpdate['life']['offer']>
  /** Second chances that can still be bought after this one. */
  left: number
  buyKey: string
  declineKey: string
  onBuy: () => void
  onDecline: () => void
}

const formatNumber = new Intl.NumberFormat('fr-FR').format

/**
 * The player is down with no second wind left: a few seconds to buy another
 * one, or to give the run up. The keyboard decides as well as the buttons,
 * since the mouse is still held by the game.
 */
export function SecondChanceOffer({ offer, left, buyKey, declineKey, onBuy, onDecline }: SecondChanceOfferProps) {
  return (
    <Screen
      label="Seconde chance"
      veil="dim"
      className="ui-screen--centered chance"
      hints={[
        { keys: buyKey, label: 'Acheter' },
        { keys: declineKey, label: 'Renoncer' },
      ]}
    >
      <Heading level={1} title="SECONDE CHANCE ?" subtitle="Vous êtes à terre. Relevez-vous une fois de plus, ou laissez la partie là." />
      <Panel className="chance__countdown" aria-label="Secondes pour décider">
        {offer.seconds}
      </Panel>
      <div className="ui-actions">
        <Button autoFocus variant="primary" disabled={offer.paying} onClick={onBuy}>
          ACHETER <RoyIcon /> {formatNumber(offer.price)} ROY
        </Button>
        <Button disabled={offer.paying} onClick={onDecline}>
          RENONCER
        </Button>
      </div>
      <p className="ui-note" role="status">
        {offer.paying
          ? 'Paiement en cours…'
          : `5 s d’immunité une fois relevé. ${left > 0 ? `Encore ${left} seconde chance achetable après celle-ci.` : 'Dernière seconde chance de la partie.'}`}
      </p>
    </Screen>
  )
}
