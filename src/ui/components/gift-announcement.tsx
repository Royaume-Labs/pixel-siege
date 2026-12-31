/*
 * A skin given, said as a wave is: a band across the screen, the title
 * stamped in it, then what was given and what to do of it. It stays until
 * the player takes the gift or puts it off.
 */
import { Button } from "@/ui/components/button"

export interface GiftAnnouncementProps {
  /** The names of the skins given. */
  names: readonly string[]
  onTake: () => void
  onLater: () => void
}

export const GiftAnnouncement = ({ names, onTake, onLater }: GiftAnnouncementProps) => {
  return (
    <div className="gift-announcement" role="status" aria-live="polite">
      <div className="gift-announcement__card">
        <span className="gift-announcement__band" aria-hidden="true" />
        <p className="gift-announcement__kicker">Cadeau</p>
        <p className="gift-announcement__title ui-title">Vous avez reçu un cadeau</p>
        <p className="gift-announcement__detail">
          {names.join(", ")} vous {names.length > 1 ? "sont offerts" : "est offert"}.
        </p>
        <div className="gift-announcement__actions">
          <Button variant="primary" autoFocus onClick={onTake}>
            RÉCUPÉRER
          </Button>
          <Button onClick={onLater}>PLUS TARD</Button>
        </div>
      </div>
    </div>
  )
}
