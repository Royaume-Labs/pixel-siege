/*
 * The looks of a weapon on its tab « Apparences », in the three columns of the
 * page: on the left one plain list, the looks of each category under its
 * heading, the look of the base a line among the others; one line alone is
 * marked worn. A look under the pointer is tried on the weapon at once; a
 * click wears it, and the worn one again changes nothing. On the right, the
 * card of the look under the pointer, else of the one worn. Nothing is
 * decided here.
 */
import { useEffect, useState, type CSSProperties } from "react"
import { armIcon, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN, SKIN_RARITIES, skinFile, type SkinDefinition } from "@/game/data/skins"
import { finishPicture } from "@/game/data/finish-pictures"
import { finishOf } from "@/game/data/shot-finishes"
import { AttachmentChoice } from "@/ui/components/attachment-choice"
import { LookCard } from "@/ui/components/look-card"
import { wornOf } from "@/ui/screens/look-worn"

/** What the page calls a shot without a finish, as its line and its card do. */
const NO_FINISH = "Aucune"
/** The id of the line of a shot without a finish, where the worn one is read. */
const NO_FINISH_ID = "none"
const WORN = "Équipé"

/** The vignette of the default look of a weapon, drawn as the skins' ones are; the pack's own skin « Standard » keeps `standard-icon.png`. */
const defaultPicture = (weapon: string) => skinFile(weapon, "default", "-icon")

/** The picture of a skin on a weapon: its vignette; the weapon's own icon for the look of the base where its vignette is missing. */
const pictureOf = (weapon: string, skin: SkinDefinition, noStandard: boolean) =>
  skin.id === COMMON_SKIN && noStandard
    ? armIcon(KINGDOM_ARMS[weapon]?.model ?? weapon)
    : skin.id === COMMON_SKIN
      ? defaultPicture(weapon)
      : skinFile(weapon, skin.id, "-icon")

/** Whether the game has the vignette of the look of the base of a weapon: probed once, the icon of the weapon stands in without it. */
const useNoStandard = (weapon: string) => {
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    const probe = new Image()
    probe.onerror = () => setMissing(true)
    probe.src = defaultPicture(weapon)
  }, [weapon])

  return missing
}

/** The three colours of a finish of a shot: the flash, its edge and the tracer. */
const Swatches = ({ finish }: { finish: NonNullable<ReturnType<typeof finishOf>> }) => (
  <span className="locker-tile__swatches">
    {[finish.flashCore, finish.flashOuter, finish.tracer].map((colour) => (
      <span key={colour} style={{ background: `#${colour.toString(16).padStart(6, "0")}` }} />
    ))}
  </span>
)

const HEADING = "m-0 pt-2 pl-2 text-[calc(12*var(--ui-unit))] font-semibold tracking-[var(--track-wide)] uppercase text-text-dim"
const TAG = "font-bold text-(--rarity)"

export interface LockerLooksProps {
  weapon: string
  /** The categories the weapon has: a blade has no finish of shot. */
  categories: readonly ("skin" | "finish")[]
  /** The skins the player owns on it, the one worn, and the one tried under the pointer. */
  skins: readonly SkinDefinition[]
  wornSkin: string
  tried: string | null
  onTry: (skin: string | null) => void
  finishes?: {
    owned: readonly string[]
    worn: string | null
  }
  onWear: (skin: string) => void
  /** Puts a finish of shot on, or none with `null`, as `POST /api/profile/finish` takes both. */
  onWearFinish?: (finish: string | null) => void
}

export const LockerLooks = ({ weapon, categories, skins, wornSkin, tried, onTry, finishes, onWear, onWearFinish }: LockerLooksProps) => {
  const noStandard = useNoStandard(weapon)
  const hasSkins = categories.includes("skin")
  const hasFinishes = categories.includes("finish")
  const ownedFinishes = (finishes?.owned ?? []).flatMap((key) => finishOf(key) ?? [])
  // The one worn, read once: the lines and the card say the same.
  const wornLook = wornOf(skins, wornSkin, COMMON_SKIN)
  const wornFinishId = wornOf(ownedFinishes, finishes?.worn, NO_FINISH_ID)
  const shown = skins.find((skin) => skin.id === (tried ?? wornLook)) ?? null

  const watch = (id: string) => ({
    onPointerEnter: () => onTry(id),
    onPointerLeave: () => onTry(null),
    onFocus: () => onTry(id),
    onBlur: () => onTry(null),
  })
  const tag = (rarity: keyof typeof SKIN_RARITIES) => {
    const { name, color } = SKIN_RARITIES[rarity]

    return (
      <b className={TAG} style={{ "--rarity": color } as CSSProperties}>
        {name}
      </b>
    )
  }

  return (
    <>
      <div className="attachment-list" role="group" aria-label="Apparences">
        {hasSkins && <p className={HEADING}>Skin</p>}
        {hasSkins &&
          skins.map((skin) => (
            <AttachmentChoice
              key={skin.id}
              picture={pictureOf(weapon, skin, noStandard)}
              name={skin.name}
              pressed={skin.id === wornLook}
              onClick={() => skin.id !== wornLook && onWear(skin.id)}
              {...watch(skin.id)}
            >
              {tag(skin.rarity)}
              {skin.id === wornLook && WORN}
            </AttachmentChoice>
          ))}
        {hasFinishes && <p className={HEADING}>Finition de tir</p>}
        {hasFinishes && (
          <AttachmentChoice
            picture={null}
            name={NO_FINISH}
            pressed={wornFinishId === NO_FINISH_ID}
            onClick={() => wornFinishId !== NO_FINISH_ID && onWearFinish?.(null)}
          >
            {wornFinishId === NO_FINISH_ID && WORN}
          </AttachmentChoice>
        )}
        {hasFinishes &&
          ownedFinishes.map((finish) => (
            <AttachmentChoice
              key={finish.id}
              picture={finishPicture(finish.id) ?? null}
              name={finish.name}
              pressed={finish.id === wornFinishId}
              onClick={() => finish.id !== wornFinishId && onWearFinish?.(finish.id)}
            >
              {finishPicture(finish.id) ? tag(finish.rarity) : <Swatches finish={finish} />}
              {finish.id === wornFinishId && WORN}
            </AttachmentChoice>
          ))}
      </div>
      {hasSkins && shown && (
        <div className="weapon-page__side">
          <LookCard
            heading="Skin"
            name={shown.name}
            rarity={SKIN_RARITIES[shown.rarity]}
            picture={pictureOf(weapon, shown, noStandard)}
            worn={shown.id === wornLook}
            onWear={() => shown.id !== wornLook && onWear(shown.id)}
          />
        </div>
      )}
    </>
  )
}
