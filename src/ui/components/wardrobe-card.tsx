import type { ButtonHTMLAttributes } from 'react'
import { CardButton } from '@/ui/components/card-button'
import { PadlockIcon } from '@/ui/components/padlock-icon'
import { RoyPrice } from '@/ui/components/wardrobe-offer'

export interface WardrobeCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  /** The piece worn, under the name of its slot. */
  detail?: string
  picture?: string
  selected?: boolean
  /** Greyed, with a padlock; `price` is then the one to pay. */
  locked?: boolean
  price?: number | null
  /** The picture is still to come: the empty square says so. */
  loading?: boolean
  onClick: () => void
}

export function WardrobeCard({ label, detail, picture, selected, locked, price, loading, onClick, ...rest }: WardrobeCardProps) {
  return (
    <CardButton
      className={`wardrobe__card${locked ? ' wardrobe__card--locked' : ''}`}
      title={picture ? <img src={picture} alt="" /> : <span className={`wardrobe__blank${loading ? ' wardrobe__blank--loading' : ''}`} />}
      description={
        locked ? (
          <>
            <PadlockIcon />
            {label}
            {price != null && <RoyPrice amount={price} />}
          </>
        ) : (
          <>
            {label}
            {detail && <small className="wardrobe__piece">{detail}</small>}
          </>
        )
      }
      aria-pressed={selected}
      onClick={onClick}
      {...rest}
    />
  )
}
