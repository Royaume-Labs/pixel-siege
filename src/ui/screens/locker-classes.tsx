/*
 * The classes of the player, as the ways into the shop: a large tile each,
 * the main weapon of the class turning under the pointer, its two weapons
 * under, or the level that opens it. A tile enters its class. The prestige
 * waits under the row. Nothing is decided here: the server answers all.
 */
import { useState } from "react"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN } from "@/game/data/skins"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { SkinAccount } from "@/shared/types/skins"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { formatNumber } from "@/ui/screens/hud-format"
import { lockedAt } from "@/ui/screens/level-up-wording"
import { SLOT_LEVELS, type ClassBlockProps } from "@/ui/components/class-block"
import { WeaponTile } from "@/ui/screens/locker-weapon-tile"

const PRESTIGE_MESSAGE =
  "Vous revenez au niveau 0 : les armes, les mods et les difficultés sont à débloquer de nouveau. Votre rang, vos skins, vos classes et vos cosmétiques restent."

const weaponName = (id: string) => KINGDOM_ARMS[id]?.name ?? id

export interface LockerClassesProps extends Pick<ClassBlockProps, "level" | "ready" | "classes" | "classSlot" | "onPrestige" | "error"> {
  /** The skins worn, `null` until the server has answered. */
  account: SkinAccount | null
  /** A weapon in its skin, shown on a tile; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** Enters the class of a slot, after it was asked of the server. */
  onEnter: (slot: number) => void
  onBack: () => void
}

export const LockerClasses = ({
  level,
  ready = false,
  classes,
  classSlot,
  onPrestige,
  error,
  account,
  createShowcase,
  onEnter,
  onBack,
}: LockerClassesProps) => {
  const [asked, setAsked] = useState(false)

  return (
    <PageScreen title="CLASSES" subtitle="La classe de la prochaine partie" veil="solid" full onBack={onBack}>
      <div className="casier locker-tiles-row shop__sections">
        {SLOT_LEVELS.map((needed, index) => {
          const slot = index + 1
          const held = classes[slot - 1] ?? null
          const shut = level < needed

          return (
            <WeaponTile
              key={slot}
              title={`Classe ${formatNumber(slot)}`}
              description={held ? `${weaponName(held.main.id)} · ${weaponName(held.side.id)}` : shut ? lockedAt(needed) : "Vide"}
              tag={held && slot === classSlot ? "Utilisée" : undefined}
              weapons={
                held
                  ? {
                      main: { id: held.main.id, skin: account?.equipped[held.main.id] ?? COMMON_SKIN, attachments: held.main.attachments },
                      side: { id: held.side.id, skin: account?.equipped[held.side.id] ?? COMMON_SKIN, attachments: held.side.attachments },
                    }
                  : undefined
              }
              createShowcase={createShowcase}
              quiet={slot !== classSlot}
              disabled={shut || !held}
              onClick={() => onEnter(slot)}
            />
          )
        })}
      </div>
      {ready && (
        <Button className="locker-tiles-row__prestige" onClick={() => setAsked(true)}>
          PRESTIGE
        </Button>
      )}
      {error && (
        <p className="ui-note" role="alert">
          {error}
        </p>
      )}
      {asked && <ConfirmDialog title="PRESTIGE ?" message={PRESTIGE_MESSAGE} confirmLabel="PRESTIGE" onConfirm={onPrestige} onCancel={() => setAsked(false)} />}
    </PageScreen>
  )
}
