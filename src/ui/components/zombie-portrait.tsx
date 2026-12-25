import type { CSSProperties } from 'react'

export interface ZombiePortraitProps {
  /** Sprite sheet of 16 views side by side. */
  image: string
  name: string
  /** Turns round on itself instead of facing the player. */
  turning?: boolean
}

export function ZombiePortrait({ image, name, turning }: ZombiePortraitProps) {
  return (
    <span
      className={
        turning ? 'zombie-portrait zombie-portrait--turning' : 'zombie-portrait'
      }
      role="img"
      aria-label={name}
      style={{ '--sheet': `url("${image}")` } as CSSProperties}
    />
  )
}
