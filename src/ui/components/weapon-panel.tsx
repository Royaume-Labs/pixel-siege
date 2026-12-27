import { armIcon } from '@/game/data/kingdom-arms'
import type { HudWeapon, HudWeapons } from '@/ui/screens/hud-types'
import { formatNumber } from '@/ui/screens/hud-format'
import { HudFrame } from '@/ui/components/hud-frame'

const MAIN_SHAPE = '57,6 985,6 995,30 1010,30 1020,53 1020,248 997,263 975,300 300,300 260,258 85,258 65,281 35,281 25,253 0,248 0,53 25,40 35,23'
const SIDE_SHAPE = '27,0 230,0 260,29 260,212 237,239 25,239 0,214 0,29'

export interface WeaponPanelProps extends HudWeapons {
  /** Taps on a weapon, on a touch screen. */
  onSelect?: (slotNumber: number) => void
}

/**
 * The two weapons at the bottom right: the one in hand in the wide frame on
 * the left, with its ammunition, the other small on its right. Each keeps the
 * number of its key.
 */
export function WeaponPanel({ items, activeSlot, onSelect }: WeaponPanelProps) {
  // The slot in hand first, the other one after.
  const shown = [activeSlot, ...items.map((_, slot) => slot).filter((slot) => slot !== activeSlot)]

  return (
    <section className="weapons" aria-label="Armes">
      {shown.map((slot, index) => {
        const weapon = items[slot]
        return (
          <HudFrame
            key={slot}
            className={['weapon', index === 0 ? 'weapon--main' : 'weapon--side', slot === activeSlot ? 'weapon--active' : ''].join(' ')}
            shape={index === 0 ? MAIN_SHAPE : SIDE_SHAPE}
            size={index === 0 ? [1020, 300] : [260, 239]}
            aria-current={slot === activeSlot ? 'true' : undefined}
            aria-label={weapon?.name ?? 'vide'}
            onPointerDown={onSelect && (() => onSelect(slot + 1))}
          >
            {weapon && <WeaponContent {...weapon} />}
            <kbd className="weapon__key">{slot + 1}</kbd>
          </HudFrame>
        )
      })}
    </section>
  )
}

/** Melee weapons have no `magazine`: the counter is hidden. */
function WeaponContent({ name, model, magazine, reserve }: HudWeapon) {
  return (
    <>
      <img className="weapon__silhouette" src={armIcon(model)} alt="" />
      {magazine !== undefined && (
        <p className="weapon__ammo">
          <span className="weapon__magazine">{formatNumber(magazine)}</span>
          <span className="weapon__bar"> / </span>
          <span>{formatNumber(reserve!)}</span>
        </p>
      )}
      <p className="weapon__name">{name}</p>
    </>
  )
}
