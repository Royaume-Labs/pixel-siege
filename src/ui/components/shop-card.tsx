/*
 * A thing on sale in the lists of a shop: its picture over the name and
 * what it costs, the rarity in a frame. The picture fills the card, or
 * stays whole as an icon.
 */

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react"
import { classNames } from "@/ui/components/class-names"
import { PictureLayers } from "@/ui/components/picture-layers"

export interface ShopCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  rarity: {
    name: string
    color: string
  }
  picture?: string
  /** The picture in layers, a piece each, instead of `picture`. */
  layers?: readonly {
    src: string
    locked?: boolean
  }[]
  /** The picture is kept whole, on the upper half of the card. */
  icon?: boolean
  name: string
  /** Said over the picture, at its top right. */
  corner?: ReactNode
  children?: ReactNode
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const ShopCard = ({ rarity, picture, layers, icon, corner, name, className, children, ...rest }: ShopCardProps) => {
  return (
    <button type="button" className={classNames("outfit", className)} style={tint(rarity.color)} {...rest}>
      {layers ? (
        <PictureLayers layers={layers} className={classNames("outfit__picture", icon && "outfit__picture--icon")} />
      ) : picture ? (
        <img className={classNames("outfit__picture", icon && "outfit__picture--icon")} src={picture} alt="" loading="lazy" />
      ) : (
        <span className={classNames("outfit__picture outfit__picture--loading", icon && "outfit__picture--icon")} />
      )}
      {corner}
      <span className="outfit__rarity">{rarity.name}</span>
      <span className="outfit__text">
        <span className="outfit__name">{name}</span>
        {children}
      </span>
    </button>
  )
}
