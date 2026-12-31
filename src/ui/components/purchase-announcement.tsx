import { useEffect, useEffectEvent } from "react"

/** Time the card stays up before the caller removes it. CSS runs for as long. */
export const PURCHASE_ANNOUNCEMENT_MS = 1800

export interface PurchaseAnnouncementProps {
  /** Small line over the title, such as the shop it comes from. */
  kicker: string
  title: string
  /** What was bought, under the title. */
  detail?: string
  onDone: () => void
}

/**
 * Title card of a successful purchase, in the style of the wave card. It stays
 * a moment, then leaves by itself; the caller keys it per purchase and removes
 * it from `onDone`.
 */
export const PurchaseAnnouncement = ({ kicker, title, detail, onDone }: PurchaseAnnouncementProps) => {
  const done = useEffectEvent(onDone)
  useEffect(() => {
    const timer = window.setTimeout(() => done(), PURCHASE_ANNOUNCEMENT_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="purchase-announcement" role="status">
      <div className="purchase-announcement__card">
        <span className="purchase-announcement__band" aria-hidden="true" />
        <p className="purchase-announcement__kicker">{kicker}</p>
        <p className="purchase-announcement__title ui-title">{title}</p>
        {detail && <p className="purchase-announcement__detail">{detail}</p>}
      </div>
    </div>
  )
}
