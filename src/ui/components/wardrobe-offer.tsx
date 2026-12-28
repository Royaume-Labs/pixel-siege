/*
 * The page of a piece for sale: what it is, its price, and the two clicks it
 * takes to buy it. Never in one click, as the skin shop.
 */
import { useState, type CSSProperties, type ReactNode } from 'react'
import { WARDROBE_RARITIES, type WardrobeRarity } from '@/game/data/wardrobe'
import type { WardrobePurchase } from '@/shared/types/wardrobe'
import { formatNumber } from '@/ui/screens/hud-format'
import { Button } from '@/ui/components/button'
import { ConfirmDialog } from '@/ui/components/confirm-dialog'
import { PurchaseAnnouncement } from '@/ui/components/purchase-announcement'
import { RoyIcon } from '@/ui/components/roy-icon'

export interface WardrobeOfferProps {
  name: string
  rarity: WardrobeRarity
  price: number
  /** `null` while the balance cannot be read. */
  balance: number | null
  owned: boolean
  /** Nothing is bought before the server has said what the player owns. */
  ready: boolean
  onBuy: () => Promise<WardrobePurchase | 'failed'>
  onWear: () => void
}

const REFUSALS: Readonly<Record<string, string>> = {
  insufficient: 'Pas assez de ROY.',
  'unknown-player': 'Aucun compte ROY : connectez-vous d’abord au casino.',
  failed: 'Achat impossible pour le moment.',
}

const tint = (color: string) => ({ '--rarity': color }) as CSSProperties

/** The coin and the amount: how the shop writes a price. */
export function RoyPrice({ amount, unit }: { amount: number; unit?: string }) {
  return (
    <span className="wardrobe__price">
      <RoyIcon />
      {formatNumber(amount)}
      {unit}
    </span>
  )
}

export function WardrobeOffer({ name, rarity, price, balance, owned, ready, onBuy, onWear }: WardrobeOfferProps) {
  const [asking, setAsking] = useState(false)
  const [buying, setBuying] = useState(false)
  const [note, setNote] = useState<ReactNode>('')
  const [bought, setBought] = useState(0)

  const buy = async () => {
    setAsking(false)
    setBuying(true)
    const result = await onBuy()
    setBuying(false)
    setNote(REFUSALS[result] ?? '')
    if (result === 'paid') setBought((count) => count + 1)
  }

  const { name: label, color } = WARDROBE_RARITIES[rarity]

  return (
    <div className="wardrobe__offer" style={tint(color)}>
      <p className="wardrobe__line">
        <b className="wardrobe__rarity">{label}</b> — <RoyPrice amount={price} />
      </p>
      <Button variant="primary" disabled={!ready || buying} onClick={() => (owned ? onWear() : setAsking(true))}>
        {owned ? 'ÉQUIPER' : 'ACHETER'}
      </Button>
      <p className="wardrobe__line wardrobe__balance">Solde : {balance == null ? '—' : formatNumber(balance)}</p>
      <p className="wardrobe__note" role="status">
        {note}
      </p>
      {asking && (
        <ConfirmDialog
          title="Acheter cette pièce ?"
          message={
            <>
              {name} ({label}) : <RoyPrice amount={price} unit=" ROY" />
            </>
          }
          confirmLabel="ACHETER"
          onConfirm={() => void buy()}
          onCancel={() => setAsking(false)}
        />
      )}
      {bought > 0 && <PurchaseAnnouncement key={bought} kicker="Vestiaire" title="Achat réussi" detail={name} onDone={() => setBought(0)} />}
    </div>
  )
}
