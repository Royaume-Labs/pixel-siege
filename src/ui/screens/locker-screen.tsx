/*
 * CASIER: the classes of the player; the weapons of the class chosen, and
 * the page that changes one; the page of a weapon, its workbench, its looks
 * and its attachments. Without a profile, the page says so: nothing of the
 * game is drawn behind them.
 */
import { useState } from "react"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { SkinAccount } from "@/shared/types/skins"
import type { ClassBlockProps } from "@/ui/components/class-block"
import type { AttachmentOrder, AttachmentPurchase, ProfileAnswer } from "@/ui/hooks/use-profile"
import { PageScreen } from "@/ui/components/page-screen"
import { LockerArmoury, type TuneOrder, type TunePurchase } from "@/ui/screens/locker-armoury"
import { LockerClasses } from "@/ui/screens/locker-classes"
import { LockerWeaponChoice } from "@/ui/screens/locker-weapon-choice"
import { LockerWeapons } from "@/ui/screens/locker-weapons"
import type { Place } from "@/ui/screens/locker-places"

export interface LockerScreenProps {
  account: SkinAccount | null
  /** A weapon in its skin, shown on a tile or on the stage; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  onWear: (weapon: string, skin: string) => void
  onBack: () => void
  /** The classes of the player; absent for a player without a profile. */
  classes?: ClassBlockProps
  /** The finishes of a shot the player owns and the one worn. */
  finishes?: {
    owned: readonly string[]
    worn: string | null
  }
  /** Puts a finish of shot on, or none with `null`, as `POST /api/profile/finish` takes both. */
  onWearFinish?: (finish: string | null) => void
  /** Buys one more level of a tune for a weapon of a class, as `POST /api/shop/tunes` does. */
  onBuyTune?: (order: TuneOrder) => Promise<TunePurchase>
  /** The attachments the player bought with ROY. */
  attachments?: readonly string[]
  /** Puts an attachment on a weapon of a class, or takes it off, as `POST /api/profile/attachments` does. */
  onMountAttachment?: (order: AttachmentOrder) => Promise<ProfileAnswer>
  /** Buys an attachment for ROY, as `POST /api/shop/attachments` does. */
  onBuyAttachment?: (attachment: string) => Promise<AttachmentPurchase>
}

/** Where the player is. */
type View =
  { name: "classes" } | {
    name: "weapons"
    slot: number
  } | {
    name: "choice"
    slot: number
    place: Place
  } | {
    name: "weapon"
    slot: number
    place: Place
  }

const CLASSES: View = { name: "classes" }

export const LockerScreen = ({
  account,
  createShowcase,
  onWear,
  onBack,
  classes,
  finishes,
  onWearFinish,
  onBuyTune,
  attachments,
  onMountAttachment,
  onBuyAttachment,
}: LockerScreenProps) => {
  const [view, setView] = useState<View>(CLASSES)
  /** The slot entered, which may be the one just chosen and not yet answered. */
  const entered = view.name === "classes" ? (classes?.classSlot ?? 1) : view.slot
  const held = classes?.classes[entered - 1] ?? null

  if (!classes) {
    return (
      <PageScreen title="CASIER" subtitle="Vos classes" veil="solid" onBack={onBack}>
        <p className="ui-note casier" role="status">
          Profil indisponible.
        </p>
      </PageScreen>
    )
  }

  if (view.name === "classes" || !held) {
    return (
      <LockerClasses
        level={classes.level}
        ready={classes.ready}
        classes={classes.classes}
        classSlot={classes.classSlot}
        onPrestige={classes.onPrestige}
        error={classes.error}
        account={account}
        createShowcase={createShowcase}
        onEnter={(slot) => {
          // Another class than the one in use is asked of the server, then entered.
          if (slot !== classes.classSlot) classes.onChooseSlot(slot)
          setView({ name: "weapons", slot })
        }}
        onBack={onBack}
      />
    )
  }

  if (view.name === "weapons") {
    return (
      <LockerWeapons
        held={held}
        slot={entered}
        account={account}
        createShowcase={createShowcase}
        onOpen={(place) => setView({ name: "weapon", slot: entered, place })}
        onChange={(place) => setView({ name: "choice", slot: entered, place })}
        onBack={() => setView(CLASSES)}
      />
    )
  }

  if (view.name === "choice") {
    return (
      <LockerWeaponChoice
        place={view.place}
        held={held}
        slot={entered}
        unlocked={classes.unlocked}
        account={account}
        onChangeWeapons={classes.onChangeWeapons}
        onBack={() => setView({ name: "weapons", slot: entered })}
      />
    )
  }

  return (
    <LockerArmoury
      key={`${view.slot}:${view.place}:${held[view.place].id}`}
      weapon={held[view.place]}
      place={view.place}
      classLabel={held.name}
      slot={entered}
      level={classes.level}
      account={account}
      finishes={finishes}
      attachments={attachments}
      createShowcase={createShowcase}
      onBuyTune={onBuyTune}
      onWear={onWear}
      onWearFinish={onWearFinish}
      onMountAttachment={onMountAttachment}
      onBuyAttachment={onBuyAttachment}
      onBack={() => setView({ name: "weapons", slot: entered })}
    />
  )
}
