/*
 * The looks of a weapon on its tab « Apparences », in the three columns of the
 * page: on the left, a line a category, and under the one opened a line a look
 * the player owns; a look under the pointer is tried on the weapon at once, a
 * click wears it. On the right, the card of the look shown: its picture, its
 * name, its rarity, and the way to wear it. Nothing is decided here.
 */
import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react"
import { armIcon, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN, SKIN_RARITIES, skinFile, type SkinDefinition } from "@/game/data/skins"
import { finishPicture } from "@/game/data/finish-pictures"
import { finishOf, type ShotFinish } from "@/game/data/shot-finishes"
import { Button } from "@/ui/components/button"
import { Panel } from "@/ui/components/panel"
import { formatNumber } from "@/ui/screens/hud-format"
import { LOOKS, type Look, type LookCategory } from "@/ui/screens/locker-places"

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

const owned = (count: number) => `${formatNumber(count)} possédé${count > 1 ? "s" : ""}`
/** What the page calls a shot without a finish, as its card does. */
const NO_FINISH = "Aucune"
const WORN = "Équipé"

const hex = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`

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
function useNoStandard(weapon: string) {
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    const probe = new Image()
    probe.onerror = () => setMissing(true)
    probe.src = defaultPicture(weapon)
  }, [weapon])

  return missing
}

/** The three colours of a finish of a shot: the flash, its edge and the tracer. */
const Swatches = ({ finish }: { finish: ShotFinish }) => (
  <span className="locker-tile__swatches">
    {[finish.flashCore, finish.flashOuter, finish.tracer].map((colour) => (
      <span key={colour} style={{ background: hex(colour) }} />
    ))}
  </span>
)

/** A line of the list: the picture, the name, the state. */
const Line = ({ pressed, picture, fallback, name, state, className = "", ...rest }: {
  pressed: boolean
  picture?: string
  fallback?: ReactNode
  name: string
  state: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" className={`attachment-choice attachment-choice--look ${className}`.trim()} aria-pressed={pressed} {...rest}>
    {picture ? <img src={picture} alt="" /> : (fallback ?? <span className="attachment-choice__blank" />)}
    <span className="attachment-choice__name">{name}</span>
    <span className="attachment-choice__state">{state}</span>
  </button>
)

export interface LockerLooksProps {
  weapon: string
  /** The categories the weapon has: a blade has no finish of shot. */
  categories: readonly LookCategory[]
  /** The category opened, `null` while the categories alone are shown. */
  category: LookCategory | null
  onCategory: (category: LookCategory) => void
  /** The skins the player owns on it, the one worn, and the one tried under the pointer. */
  skins: readonly SkinDefinition[]
  wornSkin: string
  /** The skin tried under the pointer. */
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

export function LockerLooks({ weapon, categories, category, onCategory, skins, wornSkin, tried, onTry, finishes, onWear, onWearFinish }: LockerLooksProps) {
  const noStandard = useNoStandard(weapon)
  const worn = skins.find((skin) => skin.id === wornSkin) ?? skins[0]
  const ownedFinishes = (finishes?.owned ?? []).flatMap((key) => finishOf(key) ?? [])

  const wornFinish = ownedFinishes.find((finish) => finish.id === finishes?.worn) ?? null

  /** The look on the card: the skin under the pointer, else the one worn; the finish worn. */
  const shownSkin = skins.find((skin) => skin.id === (tried ?? wornSkin)) ?? null

  return (
    <>
      <div className="attachment-list" role="group" aria-label="Apparences">
        {categories.map((id) => {
          const label = LOOKS.find(({ id: key }) => key === id)!.label
          const skin = id === "skin"

          return [
            <Line
              key={id}
              pressed={category === id}
              picture={skin ? (worn ? pictureOf(weapon, worn, noStandard) : undefined) : wornFinish ? finishPicture(wornFinish.id) : undefined}
              fallback={skin ? undefined : wornFinish ? <Swatches finish={wornFinish} /> : undefined}
              name={label}
              state={`${skin ? (worn?.name ?? "") : (wornFinish?.name ?? NO_FINISH)} · ${owned(skin ? skins.length : ownedFinishes.length)}`}
              className="attachment-choice--category"
              onClick={() => onCategory(id)}
            />,
            skin &&
              category === "skin" &&
              skins.map((entry) => {
                const { name: rarity, color } = SKIN_RARITIES[entry.rarity]

                return (
                  <Line
                    key={entry.id}
                    pressed={entry.id === wornSkin}
                    picture={pictureOf(weapon, entry, noStandard)}
                    name={entry.name}
                    state={
                      <>
                        <b className="skin-shop__rarity" style={tint(color)}>
                          {rarity}
                        </b>
                        {entry.id === wornSkin && WORN}
                      </>
                    }
                    onPointerEnter={() => onTry(entry.id)}
                    onPointerLeave={() => onTry(null)}
                    onFocus={() => onTry(entry.id)}
                    onBlur={() => onTry(null)}
                    onClick={() => onWear(entry.id)}
                  />
                )
              }),
            !skin &&
              category === "finish" && [
                <Line
                  key="none"
                  pressed={finishes?.worn == null}
                  name={NO_FINISH}
                  state={finishes?.worn == null ? WORN : undefined}
                  onClick={() => onWearFinish?.(null)}
                />,
                ...ownedFinishes.map((finish) => {
                  const { name: rarity, color } = SKIN_RARITIES[finish.rarity]
                  const picture = finishPicture(finish.id)

                  return (
                    <Line
                      key={finish.id}
                      pressed={finish.id === finishes?.worn}
                      picture={picture}
                      fallback={<Swatches finish={finish} />}
                      name={finish.name}
                      state={
                        <>
                          <b className="skin-shop__rarity" style={tint(color)}>
                            {rarity}
                          </b>
                          {finish.id === finishes?.worn && WORN}
                        </>
                      }
                      onClick={() => onWearFinish?.(finish.id)}
                    />
                  )
                }),
              ],
          ]
        })}
      </div>
      {category && (
        <div className="weapon-page__side">
          <LooksCard
            category={category}
            look={
              category === "finish"
                ? wornFinish && { name: wornFinish.name, rarity: wornFinish.rarity }
                : shownSkin && { name: shownSkin.name, rarity: shownSkin.rarity }
            }
            picture={
              category === "finish" ? (wornFinish ? finishPicture(wornFinish.id) : undefined) : shownSkin ? pictureOf(weapon, shownSkin, noStandard) : undefined
            }
            fallback={category === "finish" && wornFinish ? <Swatches finish={wornFinish} /> : undefined}
            worn={category === "finish" ? true : shownSkin?.id === wornSkin}
            onWear={category === "finish" ? undefined : () => shownSkin && onWear(shownSkin.id)}
          />
        </div>
      )}
    </>
  )
}

export interface LooksCardProps {
  category: LookCategory | null
  /** The look shown: the one under the pointer, else the one worn. */
  look: Look | null
  picture?: string
  fallback?: ReactNode
  /** Whether the look shown is the one worn, and the way to wear it. */
  worn?: boolean
  onWear?: () => void
}

/** What is said of the look shown, on the right of the tab: the category, its name and its rarity; open, its picture and the way to wear it. */
export function LooksCard({ category, look, picture, fallback, worn, onWear }: LooksCardProps) {
  const label = category ? LOOKS.find(({ id }) => id === category)!.label : "Apparence"

  return (
    <Panel
      className="outfit-page__panel ui-panel attachment-card attachment-card--look"
      style={tint(look ? SKIN_RARITIES[look.rarity].color : "")}
      aria-label="Apparence"
    >
      {category ? (
        <>
          <p className="attachment-card__mount">{label}</p>
          <span className="attachment-card__picture locker-look-tile__picture">{picture ? <img src={picture} alt="" /> : fallback}</span>
          <p className="ui-title attachment-card__name">{look?.name ?? NO_FINISH}</p>
          {look && <b className="skin-shop__rarity">{SKIN_RARITIES[look.rarity].name}</b>}
          {worn ? (
            <p className="ui-note">{WORN}</p>
          ) : (
            <Button variant="primary" className="attachment-card__buy" onClick={onWear}>
              ÉQUIPER
            </Button>
          )}
        </>
      ) : (
        <dl className="skin-page__facts">
          <dt>{label}</dt>
          <dd>{look?.name ?? NO_FINISH}</dd>
          <dt>Rareté</dt>
          <dd>{look && <b className="skin-shop__rarity">{SKIN_RARITIES[look.rarity].name}</b>}</dd>
        </dl>
      )}
    </Panel>
  )
}
