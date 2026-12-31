/*
 * The weapons of a class: the main weapon and the sidearm as two large
 * tiles, each turning under the pointer in its worn skin, with the way to
 * another weapon at its bottom. The picture and the title open the page of
 * the weapon.
 */
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN } from "@/game/data/skins"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { SkinAccount } from "@/shared/types/skins"
import { Button } from "@/ui/components/button"
import { PageScreen } from "@/ui/components/page-screen"
import type { ClassBlockProps } from "@/ui/components/class-block"
import { PLACES, type Place } from "@/ui/screens/locker-places"
import { tunesLine, weaponOf } from "@/ui/screens/locker-wording"
import { WeaponTile } from "@/ui/screens/locker-weapon-tile"

const weaponName = (id: string) => KINGDOM_ARMS[id]?.name ?? id

export interface LockerWeaponsProps {
  /** The class whose weapons are shown, and its slot. */
  held: NonNullable<ClassBlockProps["classes"][number]>
  slot: number
  /** The skins worn, `null` until the server has answered. */
  account: SkinAccount | null
  /** A weapon in its skin, shown on a tile; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** Opens the page of a weapon of the class. */
  onOpen: (place: Place) => void
  /** Opens the page that changes the weapon of a slot. */
  onChange: (place: Place) => void
  onBack: () => void
}

export const LockerWeapons = ({ held, account, createShowcase, onOpen, onChange, onBack }: LockerWeaponsProps) => {
  return (
    <PageScreen title={held.name} subtitle="Armes de la classe" veil="solid" full fill onBack={onBack}>
      <div className="casier locker-tiles-row shop__sections locker-tiles-row--two">
        {PLACES.map(({ id, label }) => {
          const { id: weaponId, rarity, tunes, attachments } = held[id]
          const row = weaponOf(weaponId)

          return (
            <WeaponTile
              key={id}
              title={weaponName(weaponId)}
              description={[label, row?.type, `Niveaux : ${tunesLine(tunes, rarity) || "Aucun"}`].filter(Boolean).join(" · ")}
              weapons={{
                main: { id: weaponId, skin: account?.equipped[weaponId] ?? COMMON_SKIN, attachments },
              }}
              createShowcase={createShowcase}
              onClick={() => onOpen(id)}
              action={<Button onClick={() => onChange(id)}>CHANGER L’ARME</Button>}
            />
          )
        })}
      </div>
    </PageScreen>
  )
}
