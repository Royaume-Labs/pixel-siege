/*
 * A group of the lists of a shop: its name, a tag in the colour of a
 * rarity, how many things it holds; then its cards.
 */

import type { CSSProperties, ReactNode } from "react"

export interface ShopGroupProps {
  id: string
  className: string
  label: string
  name: string
  tag?: {
    name: string
    color: string
  }
  /** The colour of the name alone, where a tag would repeat it. */
  tint?: string
  count: string
  children: ReactNode
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const ShopGroup = ({ id, className, label, name, tag, tint: colour = tag?.color, count, children }: ShopGroupProps) => {
  return (
    <section className={className} data-group={id} aria-label={label}>
      <header className="outfits__head" style={colour ? tint(colour) : undefined}>
        <h2 className="outfits__name">{name}</h2>
        {tag && <b className="skin-shop__rarity">{tag.name}</b>}
        <span className="outfits__count">{count}</span>
      </header>
      {children}
    </section>
  )
}
