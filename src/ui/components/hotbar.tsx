import { HotbarSlot, type HotbarItem } from './hotbar-slot.tsx'

// Two weapons of any kind, then one melee slot.
export const HOTBAR_SLOT_COUNT = 3

export interface HotbarProps {
  items: readonly (HotbarItem | null)[]
  activeSlot: number
  /** Taps on a slot, on a touch screen. */
  onSelect?: (slotNumber: number) => void
}

/**
 * The loadout along the bottom centre: two weapon slots and one melee slot.
 * Empty slots are still drawn so the layout stays fixed.
 *
 * `items[i]` fills slot `i + 1`; the last slot is the melee one.
 */
export function Hotbar({ items, activeSlot, onSelect }: HotbarProps) {
  return (
    <ol className="hotbar" aria-label="Armes">
      {Array.from({ length: HOTBAR_SLOT_COUNT }, (_, index) => (
        <HotbarSlot
          key={index}
          slotNumber={index + 1}
          item={items[index] ?? null}
          active={index === activeSlot}
          melee={index === HOTBAR_SLOT_COUNT - 1}
          onSelect={onSelect}
        />
      ))}
    </ol>
  )
}
