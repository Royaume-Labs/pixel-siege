import { PixelIcon } from './pixel-icon.jsx'

/**
 * One numbered weapon slot, underlined with the weapon's rarity colour.
 *
 * @param {{
 *   slotNumber: number,
 *   item: { name: string, icon: string, rarity: { color: string } } | null,
 *   active: boolean,
 *   melee: boolean,
 * }} props
 */
export function HotbarSlot({ slotNumber, item, active, melee }) {
  const classNames = ['ui-panel', 'hotbar-slot']
  if (active) classNames.push('hotbar-slot--active')
  if (melee) classNames.push('hotbar-slot--melee')
  if (!item) classNames.push('hotbar-slot--empty')

  return (
    <li
      className={classNames.join(' ')}
      style={item ? { '--rarity-color': item.rarity.color } : undefined}
      aria-current={active ? 'true' : undefined}
      aria-label={
        item ? `${slotNumber} : ${item.name}` : `${slotNumber} : vide`
      }
    >
      {item && <PixelIcon name={item.icon} className="hotbar-slot__icon" />}
      <span className="hotbar-slot__key">{slotNumber}</span>
    </li>
  )
}
