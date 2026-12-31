import { armIcon } from "@/game/data/kingdom-arms"
import type { HudWeapon, HudWeapons } from "@/ui/screens/hud-types"
import { formatNumber } from "@/ui/screens/hud-format"

export interface WeaponPanelProps extends HudWeapons {
  /** Taps on a weapon, on a touch screen. */
  onSelect?: (slotNumber: number) => void
}

/**
 * The weapons at the bottom right: the one in hand in a wide plate with its
 * icon and its ammunition, the other slots in a thin plate above it. Each
 * keeps the number of its key.
 */
export const WeaponPanel = ({ items, activeSlot, onSelect }: WeaponPanelProps) => {
  // The slot in hand first, the others after.
  const shown = [activeSlot, ...items.map((_, slot) => slot).filter((slot) => slot !== activeSlot)]

  return (
    <section className="weapons" aria-label="Armes">
      {shown.map((slot, index) => {
        const weapon = items[slot]
        return (
          <div
            key={slot}
            className={["weapon", "hud-frame", index === 0 ? "weapon--main" : "weapon--side", slot === activeSlot ? "weapon--active" : ""].join(" ")}
            aria-current={slot === activeSlot ? "true" : undefined}
            aria-label={weapon?.name ?? "vide"}
            onPointerDown={onSelect && (() => onSelect(slot + 1))}
          >
            {weapon && <WeaponContent {...weapon} />}
            <kbd className="weapon__key">{slot + 1}</kbd>
          </div>
        )
      })}
    </section>
  )
}

/** Melee weapons have no `magazine`: the counter is hidden. */
const WeaponContent = ({ name, model, magazine, reserve }: HudWeapon) => {
  return (
    <>
      <img className="weapon__silhouette" src={armIcon(model)} alt="" />
      <p className="weapon__name">{name}</p>
      {magazine !== undefined && (
        <p className="weapon__ammo">
          <span className="weapon__magazine">{formatNumber(magazine)}</span>
          <span className="weapon__bar"> / </span>
          <span className="weapon__reserve">{formatNumber(reserve!)}</span>
        </p>
      )}
    </>
  )
}
