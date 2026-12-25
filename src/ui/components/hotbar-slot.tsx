import type { CSSProperties } from 'react'
const PREVIEW_PATH = '/assets/models/weapons/previews/icons'

export type HotbarItem = {
  name: string
  model: string
  rarity: { color: string }
}

export interface HotbarSlotProps {
  slotNumber: number
  item: HotbarItem | null
  active: boolean
  melee: boolean
  onSelect?: (slotNumber: number) => void
}

/**
 * One numbered weapon slot, underlined with the weapon's rarity colour.
 */
export function HotbarSlot({
  slotNumber,
  item,
  active,
  melee,
  onSelect,
}: HotbarSlotProps) {
  const classNames = ['ui-panel', 'hotbar-slot']
  if (active) classNames.push('hotbar-slot--active')
  if (melee) classNames.push('hotbar-slot--melee')
  if (!item) classNames.push('hotbar-slot--empty')

  return (
    <li
      className={classNames.join(' ')}
      style={
        item
          ? ({ '--rarity-color': item.rarity.color } as CSSProperties)
          : undefined
      }
      onPointerDown={onSelect && (() => onSelect(slotNumber))}
      aria-current={active ? 'true' : undefined}
      aria-label={
        item ? `${slotNumber} : ${item.name}` : `${slotNumber} : vide`
      }
    >
      {item && (
        <img
          className="hotbar-slot__icon"
          src={`${PREVIEW_PATH}/${item.model}.png`}
          alt=""
        />
      )}
      <span className="hotbar-slot__key">{slotNumber}</span>
    </li>
  )
}
