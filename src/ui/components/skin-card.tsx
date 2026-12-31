/*
 * A weapon skin on sale: the weapon whole in its skin, what it does in a
 * glyph at the corner, its name and its price. The frame is the rarity.
 */

import type { ButtonHTMLAttributes } from "react"
import { ShopCard } from "@/ui/components/shop-card"
import { SkinMarks } from "@/ui/components/skin-badges"

export interface SkinCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  rarity: {
    name: string
    color: string
  }
  picture: string
  name: string
  anim?: boolean
  glow?: boolean
}

export const SkinCard = ({ rarity, picture, name, anim, glow, ...rest }: SkinCardProps) => {
  return (
    <ShopCard
      rarity={rarity}
      picture={picture}
      icon
      className="outfit--skin"
      corner={(anim || glow) && <SkinMarks anim={anim} glow={glow} />}
      name={name}
      {...rest}
    />
  )
}
