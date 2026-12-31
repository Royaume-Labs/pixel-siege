import type { ButtonHTMLAttributes } from "react"
import { CardButton } from "@/ui/components/card-button"
import { classNames } from "@/ui/components/class-names"
import { PictureLayers } from "@/ui/components/picture-layers"
import { RoyPrice } from "@/ui/components/wardrobe-offer"

export interface WardrobeCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  /** The piece worn, under the name of its slot. */
  detail?: string
  /** The picture in layers, a piece each; none, the empty square. */
  layers?: readonly {
    src: string
    fallback?: string
  }[]
  /** A class of the picture: `ui-layers--bust` shows a whole soldier by his bust. */
  picture?: string
  selected?: boolean
  /** What the piece costs: said under its name, where it is for sale. */
  price?: number | null
  onClick: () => void
}

export const WardrobeCard = ({ label, detail, layers = [], picture, selected, price = null, onClick, ...rest }: WardrobeCardProps) => {
  return (
    <CardButton
      className="wardrobe__card"
      title={layers.length ? <PictureLayers layers={layers} className={classNames("wardrobe__picture", picture)} /> : <span className="wardrobe__blank" />}
      description={
        <>
          {label}
          {detail && <small className="wardrobe__piece">{detail}</small>}
          {price !== null && <RoyPrice amount={price} />}
        </>
      }
      aria-pressed={selected}
      onClick={onClick}
      {...rest}
    />
  )
}
