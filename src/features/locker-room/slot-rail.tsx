import { SLOTS, SLOT_ORDER, pieceOf } from "@/data/wardrobe"
import type { SoldierLook, WardrobeSlot } from "@/types/wardrobe"
import { Tabs, type TabItem } from "@/components/ui/tabs"

export interface SlotRailProps {
  look: SoldierLook
  view: WardrobeSlot | "collections"
  /** The whole skins the player holds. */
  outfits: number
  onSelect: (view: WardrobeSlot | "collections") => void
  className?: string
}

export const COLLECTIONS_VIEW = "collections" as const

const WORN = "font-mono text-xs font-normal tracking-normal"

/** The whole skins on top, then the eight slots of the soldier down the left, what each wears. */
export const SlotRail = ({ look, view, outfits, onSelect, className }: SlotRailProps) => {
  const second = (on: boolean) => `${WORN} ${on ? "text-text-dim" : "text-text-faint"}`
  const items: readonly TabItem[] = [
    {
      value: COLLECTIONS_VIEW,
      label: (
        <span className="flex min-w-0 flex-col gap-4">
          <span className="leading-none">Collections</span>
          <span className={second(view === COLLECTIONS_VIEW)}>{outfits} tenues complètes</span>
        </span>
      ),
      icon: "bag",
      className: "mb-28 before:absolute before:top-[calc(100%+16*var(--ui-unit))] before:left-0 before:h-2 before:w-full before:bg-line before:content-['']",
    },
    ...SLOT_ORDER.map((slot) => {
      const worn = look[slot] ? pieceOf(look[slot] ?? "") : null
      return {
        value: slot,
        label: (
          <span className="flex min-w-0 flex-col gap-4">
            <span className="truncate">{SLOTS[slot].label}</span>
            <span className={`${second(view === slot)} truncate`}>{worn ? worn.name : "Aucun"}</span>
          </span>
        ),
        icon: SLOTS[slot].icon,
      }
    }),
  ]
  return (
    <Tabs
      look="rail"
      label="Vestiaire"
      value={view}
      onValueChange={(value) => onSelect(value as WardrobeSlot | "collections")}
      items={items}
      className={className}
    />
  )
}
