import { formatNumber } from '../screens/hud-format.js'
import { SvgIcon } from './svg-icon.jsx'

/**
 * One numbered hotbar slot. The item count is shown only for stackable items.
 *
 * @param {{
 *   slotNumber: number,
 *   item: { name: string, icon: string, count?: number, stackable?: boolean } | null,
 *   active: boolean,
 * }} props
 */
export function HotbarSlot({ slotNumber, item, active }) {
  const className = active ? 'hotbar-slot hotbar-slot--active' : 'hotbar-slot'
  const showCount =
    item !== null && item.stackable === true && item.count !== undefined

  return (
    <li
      className={className}
      aria-current={active ? 'true' : undefined}
      aria-label={
        item ? `${slotNumber} : ${item.name}` : `${slotNumber} : vide`
      }
    >
      {item && <SvgIcon name={item.icon} className="hotbar-slot__icon" />}
      {showCount && (
        <span className="hotbar-slot__count">{formatNumber(item.count)}</span>
      )}
      <span className="hotbar-slot__key">{slotNumber}</span>
    </li>
  )
}
