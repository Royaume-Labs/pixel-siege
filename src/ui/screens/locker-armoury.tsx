/*
 * The page of a weapon of a class, on the model of the armoury of Black Ops
 * 6: the weapon large in the middle, turned by hand; three tabs. RÉGLAGES:
 * the card of the weapon and its bars on the right, the tiles of the
 * workbench under. APPARENCES: a tile by category, then what the player owns
 * in the category opened, tried on the weapon under the pointer.
 * ACCESSOIRES: the mounts of the weapon in a list on the left, the weapon
 * zoomed on the mount opened, the attachment's card on the right with what
 * it changes and nothing else; the three on one line under the title. A
 * weapon not redone with its parts says its attachments are not available
 * yet. Nothing is paid or decided here: the server answers all.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { attachmentOf, attachmentsBack, attachmentsKey, MOUNT_LABELS, mountsOf, withAttachments, type AttachmentLoadout, type AttachmentMount } from "@/game/weapons/attachments"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { RARITIES } from "@/game/data/rarities"
import { COMMON_SKIN, skinKey, skinsOf } from "@/game/data/skins"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS, type ShotEffects } from "@/game/data/shot-effects"
import { finishOf, finishedEffects } from "@/game/data/shot-finishes"
import { TUNES, type Tunes, type TuneStat } from "@/game/data/stations"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { SkinAccount } from "@/shared/types/skins"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { PreviewState } from "@/ui/components/preview-state"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { RoyPrice } from "@/ui/components/wardrobe-offer"
import type { AttachmentOrder, AttachmentPurchase, ProfileAnswer } from "@/ui/hooks/use-profile"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { formatNumber } from "@/ui/screens/hud-format"
import { LockerAttachmentCard } from "@/ui/screens/locker-attachment-card"
import { LockerAttachments, TRIED_DEFAULT } from "@/ui/screens/locker-attachments"
import { LockerLooks, LooksCard } from "@/ui/screens/locker-looks"
import { OptionGroup } from "@/ui/components/option-group"
import { LockerTuneCard, LockerTunes } from "@/ui/screens/locker-tunes"
import { LOOKS, type Look, type LookCategory, type Place } from "@/ui/screens/locker-places"
import { LockerMounts } from "@/ui/screens/locker-mounts"
import { homeTunePrice } from "@/ui/screens/locker-stats"
import { TUNE_REFUSALS, tunesLine, tunesOfWeapon, weaponLine, weaponOf } from "@/ui/screens/locker-wording"

/** What is asked of `POST /api/shop/tunes`: a class, which of its weapons, and the characteristic. */
export interface TuneOrder {
  slot: number
  weapon: Place
  stat: TuneStat
}

/** What the workbench answers: paid, or why not. */
export type TunePurchase = "paid" | "insufficient" | "unknown-player" | "maxed" | "locked" | "failed"

export interface LockerArmouryProps {
  /** The weapon shown, with its rarity, its levels and what is mounted on it. */
  weapon: {
    id: string
    rarity: number
    tunes: Tunes
    attachments?: AttachmentLoadout
  }
  place: Place
  /** The name of its class, and the slot of that class as the server counts them. */
  classLabel: string
  slot: number
  /** Level of the player, which opens the tunes and the attachments. */
  level: number
  /** The ROY of the player and the skins worn: `null` until the server has answered. */
  account: SkinAccount | null
  /** The finishes of a shot the player owns and the one worn. */
  finishes?: {
    owned: readonly string[]
    worn: string | null
  }
  /** The attachments the player bought with ROY; absent, none is. */
  attachments?: readonly string[]
  /** The weapon alone on its page, turned by hand. Absent, the page says the preview is unavailable. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** Buys one more level of a tune; absent, the workbench sells nothing. */
  onBuyTune?: (order: TuneOrder) => Promise<TunePurchase>
  onWear: (weapon: string, skin: string) => void
  /** Puts a finish of shot on, or none with `null`, as `POST /api/profile/finish` takes both. */
  onWearFinish?: (finish: string | null) => void
  /** Puts an attachment on the weapon, or takes it off with `null`; absent, nothing is mounted. */
  onMountAttachment?: (order: AttachmentOrder) => Promise<ProfileAnswer>
  /** Buys an attachment for ROY; absent, nothing is sold. */
  onBuyAttachment?: (attachment: string) => Promise<AttachmentPurchase>
  onBack: () => void
}

const TABS = ["RÉGLAGES", "APPARENCES", "ACCESSOIRES"] as const

type Tab = (typeof TABS)[number]

/** What the tab says of a weapon not redone with its parts yet. */
export const NOT_YET = "Les accessoires de cette arme ne sont pas encore disponibles."

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

const weaponName = (id: string) => KINGDOM_ARMS[id]?.name ?? id

/** The picture of a preview is asked once the preview exists, not as it opens. */
const nothing = () => undefined

/** What is mounted on the weapon as the attachments tab shows it: the one under the pointer in the place of the mounted one on the mount opened; the default of that mount, nothing there. */
const shownWith = (mounted: AttachmentLoadout, mount: AttachmentMount | null, tried: string | null): AttachmentLoadout => {
  const shown = { ...mounted }

  if (mount === null) return shown

  const id = tried === TRIED_DEFAULT ? null : (tried ?? mounted[mount] ?? null)
  if (id === null) delete shown[mount]
  else shown[mount] = id
  return shown
}

export function LockerArmoury({
  weapon,
  place,
  classLabel,
  slot,
  level,
  account,
  finishes,
  attachments,
  createShowcase,
  onBuyTune,
  onWear,
  onWearFinish,
  onMountAttachment,
  onBuyAttachment,
  onBack,
}: LockerArmouryProps) {
  const { id, tunes } = weapon
  const row = weaponOf(id)
  const rarity = RARITIES[weapon.rarity] ?? RARITIES[0]!
  const worn = account?.equipped[id] ?? COMMON_SKIN
  const mounted = weapon.attachments ?? {}
  // The bars and the tiles say what the weapon fights with: its levels and what is mounted on it.
  const fought = withAttachments(tunes, mounted)
  const model = useRef<HTMLCanvasElement>(null)
  const { preview: alone, failed } = useLivePreview(createShowcase, model, nothing)

  /** The tab shown; on APPARENCES the category opened and on ACCESSOIRES the mount opened, `null` while the lists are shown. */
  const [tab, setTab] = useState<Tab>(TABS[0])
  const [category, setCategory] = useState<LookCategory | null>(null)
  const [mount, setMount] = useState<AttachmentMount | null>(null)
  /** The skin, or the attachment, under the pointer, tried on the weapon at once. */
  const [tried, setTried] = useState<string | null>(null)

  const looks = tab === "APPARENCES"
  const tuning = tab === "RÉGLAGES"
  const attaching = tab === "ACCESSOIRES"
  const available = mountsOf(id).length > 0
  // On the looks the skin under the pointer is tried on the weapon; on the attachments, the attachment under the pointer in the place of the mounted one.
  const skinShown = attaching ? worn : (tried ?? worn)
  const shownKey = attachmentsKey(shownWith(mounted, attaching ? mount : null, tried))

  useEffect(() => {
    alone
      ?.weapon(id, skinShown, attachmentsBack(shownKey) ?? {})
      .then(() => {
        // The attachments tab frames the mount opened; the finishes of a shot the muzzle; every other, the whole weapon.
        alone.focus(attaching && available ? mount : null)
        return alone.zoomMuzzle(looks && category === "finish")
      })
      .catch((cause: unknown) => console.error("Cannot show the weapon", cause))
  }, [alone, id, skinShown, shownKey, attaching, looks, category, mount, available])

  /** The tune whose level is asked, and what the workbench answered. */
  const [asked, setAsked] = useState<TuneStat | null>(null)
  /** The characteristic chosen on the tab of the workbench, its card on the right; the first one by default. */
  const [picked, setPicked] = useState<TuneStat | null>(null)
  const chosen = picked ?? tunesOfWeapon(id)[0] ?? null
  const [buying, setBuying] = useState(false)
  const [note, setNote] = useState("")
  const [bought, setBought] = useState<{
    count: number
    name: string
  } | null>(null)

  const buy = async (stat: TuneStat) => {
    setAsked(null)

    if (!onBuyTune) return

    setBuying(true)
    const answer = await onBuyTune({ slot, weapon: place, stat })
    setBuying(false)
    setNote(TUNE_REFUSALS[answer] ?? "")

    if (answer === "paid") setBought((last) => ({ count: (last?.count ?? 0) + 1, name: `${TUNES[stat].name} · ${weaponName(id)}` }))
  }

  const askedLevel = asked ? (tunes[asked] ?? 0) + 1 : 0
  // What is owned and can go on: the look of the base, and the skins bought for this weapon or for all.
  const owned = skinsOf(id).filter((skin) => skin.id === COMMON_SKIN || account?.owned.includes(skinKey(id, skin.id)))

  const shoots = !!row && !row.melee && !row.thrown
  const categories: readonly LookCategory[] = shoots ? LOOKS.map(({ id }) => id) : ["skin"]

  const ownedFinishes = (finishes?.owned ?? []).flatMap((key) => finishOf(key) ?? [])

  const shownWorn = owned.find((skin) => skin.id === worn) ?? null
  const wornFinish = ownedFinishes.find((finish) => finish.id === finishes?.worn) ?? null

  /** What is said of the look worn, on the card of the categories: the finish worn, else the skin worn. */
  const look: Look | null = wornFinish ? { name: wornFinish.name, rarity: wornFinish.rarity } : shownWorn && { name: shownWorn.name, rarity: shownWorn.rarity }

  /** What a shot of this weapon draws with, as a run does: the finish given, else the one worn; the look of the base without one. */
  const shotEffects = (wornFinish: string | null | undefined = finishes?.worn): ShotEffects => {
    const base = SHOT_EFFECTS[id] ?? DEFAULT_SHOT_EFFECTS
    const finish = finishOf(wornFinish ?? "")
    return finish ? finishedEffects(base, finish) : base
  }

  /** A finish chosen is worn and shot at once, with its colours: the player sees what they pick. */
  const wearFinish = (finish: string | null) => {
    onWearFinish?.(finish)
    alone?.shoot(shotEffects(finish))
  }
  // The title says where one stands, as Black Ops does: the category or the mount under the tab.
  const title = looks
    ? category
      ? `APPARENCES · ${LOOKS.find(({ id: key }) => key === category)!.label}`
      : "APPARENCES"
    : attaching && mount
      ? `ACCESSOIRES · ${MOUNT_LABELS[mount]}`
      : weaponName(id)
  // Escape goes back one level: a category or a mount opened, then the page of the weapon.
  /** Opens a mount, or closes it: what was under the pointer on another list is not tried any more. */
  const openMount = (next: AttachmentMount) => {
    setTried(null)
    setMount(next)
  }
  const closeMount = () => {
    setTried(null)
    setMount(null)
  }
  const back = () => {
    if (looks && category) return setCategory(null)
    if (attaching && mount) return closeMount()

    onBack()
  }

  /** The attachment under the pointer or the one mounted on the mount opened, none over its default, and the weapon as it fights without it. */
  const shownId = mount ? (tried === TRIED_DEFAULT ? null : (tried ?? mounted[mount] ?? null)) : null
  const shownAttachment = attaching ? (attachmentOf(shownId ?? undefined) ?? null) : null
  const without = withAttachments(tunes, mount ? { ...mounted, [mount]: undefined } : mounted)

  return (
    <PageScreen title={title} subtitle={`${weaponName(id)} · ${classLabel}`} veil="solid" full fill onBack={back}>
      <div className="casier weapon-page weapon-page--columns">
        <div className="weapon-page__stage">
          <WardrobeStage
            canvasRef={model}
            look="free"
            onLook={(yaw, pitch) => alone?.pose(yaw, pitch)}
            onRest={() => alone?.rest()}
            label={
              attaching && mount
                ? "Aperçu de l’arme, zoomé sur l’emplacement ouvert, à faire tourner en glissant"
                : "Aperçu de l’arme, à faire tourner en glissant"
            }
          >
            <PreviewState state={createShowcase ? (failed ? "failed" : alone ? "ready" : "loading") : "failed"} />
            {looks && (
              <Button className="weapon-page__shoot" disabled={!alone} onClick={() => alone?.shoot(shotEffects())}>
                TIRER
              </Button>
            )}
          </WardrobeStage>
        </div>
        <div className="weapon-page__tabs">
          <OptionGroup
            legend="Onglet de l’arme"
            options={TABS.map((label) => ({ value: label, label }))}
            value={tab}
            onChange={(value) => {
              setTab(value as Tab)
              setCategory(null)
              setMount(null)
              setTried(null)
            }}
          />
        </div>
        {tuning && (
          <>
            <div className="weapon-page__list">
              <LockerTunes weapon={weapon} chosen={chosen} level={level} onChoose={setPicked} />
              <div className="attachment-actions">
                <p className="wardrobe__note weapon-page__note" role="status">
                  {note}
                </p>
              </div>
            </div>
            <div className="weapon-page__side">
              <aside className="outfit-page__panel ui-panel" style={tint(rarity.css)} aria-label="Arme">
                <dl className="skin-page__facts">
                  <dt>Catégorie</dt>
                  <dd>{row?.type}</dd>
                  <dt>Rareté</dt>
                  <dd>
                    <b className="skin-shop__rarity">{rarity.name}</b>
                  </dd>
                  <dt>Niveaux</dt>
                  <dd>{tunesLine(fought, weapon.rarity) || "Aucun"}</dd>
                </dl>
                {row && <p className="ui-note">{weaponLine(row)}</p>}
              </aside>
              <LockerTuneCard
                weapon={weapon}
                chosen={chosen}
                level={level}
                classLabel={classLabel}
                account={account}
                sold={account?.currency === "roy" && !!onBuyTune}
                buying={buying}
                onBuy={setAsked}
              />
            </div>
            {asked && (
              <ConfirmDialog
                title="Acheter ce réglage ?"
                message={
                  <>
                    {TUNES[asked].name} · niveau {formatNumber(askedLevel)} · {weaponName(id)} :{" "}
                    <RoyPrice amount={homeTunePrice(asked, { id, rarity: weapon.rarity })} unit=" ROY" />
                  </>
                }
                confirmLabel="ACHETER"
                onConfirm={() => void buy(asked)}
                onCancel={() => setAsked(null)}
              />
            )}
            {bought && <PurchaseAnnouncement key={bought.count} kicker="Casier" title="Achat réussi" detail={bought.name} onDone={() => setBought(null)} />}
          </>
        )}
        {looks && (
          <>
            <LockerLooks
              weapon={id}
              categories={categories}
              category={category}
              onCategory={setCategory}
              skins={owned}
              wornSkin={worn}
              tried={tried}
              onTry={setTried}
              finishes={shoots ? finishes : undefined}
              onWear={(skin) => onWear(id, skin)}
              onWearFinish={wearFinish}
            />
            {category === null && (
              <div className="weapon-page__side">
                <LooksCard category={null} look={look} />
              </div>
            )}
          </>
        )}
        {attaching &&
          (!available ? (
            <p className="ui-note weapon-page__pending" role="status">
              {NOT_YET}
            </p>
          ) : (
            <>
              <div className="weapon-page__list">
                {mount ? (
                  <LockerAttachments
                    weapon={id}
                    mount={mount}
                    worn={mounted[mount] ?? null}
                    slot={slot}
                    place={place}
                    level={level}
                    owned={attachments ?? []}
                    account={account}
                    onTry={setTried}
                    onMount={onMountAttachment ?? (async () => null)}
                    onBuy={onBuyAttachment}
                    onBack={closeMount}
                  />
                ) : (
                  <LockerMounts weapon={id} worn={mounted} onOpen={openMount} />
                )}
              </div>
              <div className="weapon-page__side">
                <LockerAttachmentCard weapon={id} mount={mount} attachment={shownAttachment} fought={without} mounted={mounted} />
              </div>
            </>
          ))}
      </div>
    </PageScreen>
  )
}
