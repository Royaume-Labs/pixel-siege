const PREVIEW_PATH = '/assets/models/weapons/previews'

/**
 * One numbered weapon slot, underlined with the weapon's rarity colour.
 *
 * @param {{
 *   slotNumber: number,
 *   item: { name: string, model: string, rarity: { color: string } } | null,
 *   active: boolean,
 *   melee: boolean,
 * }} props
 */
export function HotbarSlot({ slotNumber, item, active, melee }: {
    slotNumber: number
    item: { name: string; model: string; rarity: { color: string } } | null
    active: boolean
    melee: boolean
  }) {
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
