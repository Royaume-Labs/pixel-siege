import type { HudUpdate } from "@/shared/types/hud"
import { Button } from "@/ui/components/button"
import { Heading } from "@/ui/components/heading"
import { Panel } from "@/ui/components/panel"
import { RoyIcon } from "@/ui/components/roy-icon"
import { Screen } from "@/ui/components/screen"

export interface SecondChanceOfferProps {
  offer: NonNullable<HudUpdate["life"]["offer"]>
  buyKey: string
  declineKey: string
  onBuy: () => void
  onDecline: () => void
}

const formatNumber = new Intl.NumberFormat("fr-FR").format

/**
 * The player is down: a few seconds to buy the second chance of the run, or
 * to give the run up. The keyboard decides as well as the buttons: the game
 * lets the pointer go while the offer stands.
 */
export const SecondChanceOffer = ({ offer, buyKey, declineKey, onBuy, onDecline }: SecondChanceOfferProps) => {
  return (
    <Screen
      label="Seconde chance"
      veil="dim"
      className="ui-screen--centered chance"
      hints={[
        { keys: buyKey, label: "Acheter" },
        { keys: declineKey, label: "Renoncer" },
      ]}
    >
      <Heading level={1} title="SECONDE CHANCE ?" subtitle="Vous êtes à terre. Achetez votre seconde chance, ou la partie s'arrête là." />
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
        {offer.paying ? "Paiement en cours…" : "Une seule par partie. 5 s d’immunité une fois relevé."}
      </p>
    </Screen>
  )
}
