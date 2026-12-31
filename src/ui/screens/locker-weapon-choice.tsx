/*
 * The page that changes the weapon of a slot of a class: the weapons the
 * level opens as the cards of the shop, the one held marked. Under the
 * pointer a card lights up and nothing turns: no weapon is exchanged on the
 * card. A choice asks first: the levels of the weapon that leaves are lost.
 */
import { useState } from "react"
import { armIcon, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { SIDEARMS } from "@/game/data/sidearms"
import { COMMON_SKIN, SKIN_RARITIES, skinFile } from "@/game/data/skins"
import type { SkinAccount } from "@/shared/types/skins"
import type { ClassBlockProps, ClassChange } from "@/ui/components/class-block"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { SkinCard } from "@/ui/components/skin-card"
import { PLACES, type Place } from "@/ui/screens/locker-places"
import { weaponOf } from "@/ui/screens/locker-wording"

const weaponName = (id: string) => KINGDOM_ARMS[id]?.name ?? id

export interface LockerWeaponChoiceProps {
  place: Place
  /** The class whose weapon changes, and its slot. */
  held: NonNullable<ClassBlockProps["classes"][number]>
  slot: number
  /** The weapons the level opens. */
  unlocked: readonly string[]
  /** The skins worn, `null` until the server has answered. */
  account: SkinAccount | null
  onChangeWeapons: ClassBlockProps["onChangeWeapons"]
  onBack: () => void
}

export const LockerWeaponChoice = ({ place, held, slot, unlocked, account, onChangeWeapons, onBack }: LockerWeaponChoiceProps) => {
  const label = PLACES.find(({ id }) => id === place)!.label
  const current = held[place].id
  // The weapon held stays in the list, even where the level no longer opens it.
  const open = unlocked.filter((id) => !!KINGDOM_ARMS[id] && SIDEARMS.has(id) === (place === "side"))

  const weapons = open.includes(current) ? open : [current, ...open]
  /** The vignette of the skin worn on a weapon; the weapon's own icon for the look of the base. */
  const pictureOf = (id: string) => {
    const skin = account?.equipped[id]

    return skin && skin !== COMMON_SKIN ? skinFile(id, skin, "-icon") : armIcon(KINGDOM_ARMS[id]!.model)
  }

  /** The weapon picked, asked before anything is sent. */
  const [picked, setPicked] = useState<string | null>(null)
  const change: ClassChange & { slot: number } = picked ? { slot, [place]: { id: picked, rarity: 0 } } : { slot }
  const common = SKIN_RARITIES.common

  return (
    <PageScreen title="CHANGER L’ARME" subtitle={label} veil="solid" full onBack={onBack}>
      <div className="casier locker-picks">
        <div className="outfits__grid">
          {weapons.map((id) => (
            <SkinCard
              key={id}
              rarity={common}
              picture={pictureOf(id)}
              name={weaponName(id)}
              aria-pressed={id === current}
              disabled={id === current}
              onClick={() => setPicked(id)}
            >
              {id === current ? <span className="outfit__owned">Équipée</span> : <span className="outfit__left">{weaponOf(id)?.type}</span>}
            </SkinCard>
          ))}
        </div>
        <p className="ui-note">Les niveaux de l’arme remplacée sont perdus.</p>
      </div>
      {picked && (
        <ConfirmDialog
          title="CHANGER D’ARME ?"
          message={`Les niveaux de ${weaponName(current)} sont perdus.`}
          confirmLabel="CHANGER"
          onConfirm={() => {
            onChangeWeapons(change)
            setPicked(null)
            onBack()
          }}
          onCancel={() => setPicked(null)}
        />
      )}
    </PageScreen>
  )
}
