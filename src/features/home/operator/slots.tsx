import { CLASSES } from "@/data/classes"
import { collectionOfOutfit, outfitOf } from "@/data/wardrobe"
import type { PlayerProfile } from "@/types/profile"
import type { SoldierLook } from "@/types/wardrobe"
import { OperatorSlot, BoostSlot } from "@/features/home/operator/slot"

export interface OperatorSlotsProps {
  profile: PlayerProfile
  look: SoldierLook
  now: number
  onOutfit?: () => void
  onClass?: () => void
  onBoost?: () => void
}

/** Three slots under the stage, as an inventory: the outfit, the class, the boost. */
export const OperatorSlots = ({ profile, look, now, onOutfit, onClass, onBoost }: OperatorSlotsProps) => {
  const kit = CLASSES[0]
  const outfit = outfitOf(look)
  const collection = outfit ? collectionOfOutfit(outfit) : null
  return (
    <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 gap-12">
      <OperatorSlot
        icon="shirt"
        kicker="Tenue"
        value={outfit ? outfit.name : "Tenue personnalisée"}
        detail={collection ? collection.name.replace(/\s*\(.*\)$/, "") : "Pièces choisies une à une"}
        onClick={onOutfit}
      />
      {kit ? <OperatorSlot icon="rifle" kicker="Classe" value={kit.name} detail={`${kit.main.name} · ${kit.side.name}`} onClick={onClass} /> : null}
      <BoostSlot running={profile.boosts.running} stock={profile.boosts.stock} now={now} onClick={onBoost} />
    </div>
  )
}
