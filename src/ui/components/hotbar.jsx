import { HotbarSlot } from './hotbar-slot.jsx'

export const HOTBAR_SLOT_COUNT = 9

/**
 * Nine numbered weapon slots along the bottom centre, matching the 1 to 9
 * keys. Empty slots are still drawn so the layout stays fixed.
 *
 * @param {{
 *   items: { name: string, icon: string, rarity: { color: string } }[],
 *   activeSlot: number,
 * }} props `items[i]` fills slot `i + 1`; missing entries are empty slots.
 */
export function Hotbar({ items, activeSlot }) {
  return (
    <ol className="hotbar" aria-label="Armes">
      {Array.from({ length: HOTBAR_SLOT_COUNT }, (_, index) => (
        <HotbarSlot
          key={index}
          slotNumber={index + 1}
          item={items[index] ?? null}
          active={index === activeSlot}
        />
      ))}
    </ol>
  )
}
