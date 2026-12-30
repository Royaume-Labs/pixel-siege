/*
 * The list of the attachments of a mount, on the tab of the attachments of a
 * weapon, on the model of the armoury of Black Ops 6. The first line is the
 * default of the mount, the weapon's own part, « Standard » as the casier
 * names the look of the base, with the picture of that part; choosing it
 * takes the mounted attachment off and puts the part back. Then each
 * attachment with its picture and its name, the mounted one ticked, the
 * shut ones with the level or the ROY that opens them; the one under the
 * pointer tried on the weapon at once. Under the list, RETOUR comes back to
 * the mounts. A purchase is asked first and paid by the server; a refusal is
 * said in the line under the list. Nothing is decided here.
 */
import { useState } from "react"
import { attachmentOf, attachmentsFor, MOUNT_LABELS, MOUNT_PARTS, type AttachmentDefinition, type AttachmentMount } from "@/game/weapons/attachments"
import { attachmentPicture } from "@/game/data/attachment-pictures"
import type { SkinAccount } from "@/shared/types/skins"
import type { AttachmentOrder, AttachmentPurchase, ProfileAnswer } from "@/ui/hooks/use-profile"
import { PURCHASE_REFUSALS } from "@/ui/hooks/use-purchase"
import { AttachmentChoice } from "@/ui/components/attachment-choice"
import { Button } from "@/ui/components/button"
import { CheckIcon } from "@/ui/components/check-icon"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PadlockIcon } from "@/ui/components/padlock-icon"
import { PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { RoyPrice } from "@/ui/components/wardrobe-offer"
import { classRefusal } from "@/ui/screens/class-wording"
import { lockedAt } from "@/ui/screens/level-up-wording"
import { CHOICES } from "@/ui/screens/locker-mounts"

/** What the pointer says over the default of a mount: the weapon with its own part back, nothing mounted there. */
export const TRIED_DEFAULT = "default"

/** What the casier calls the default of a mount, as it names the look of the base. */
const STANDARD = "Standard"

export interface LockerAttachmentsProps {
  weapon: string
  mount: AttachmentMount
  /** What is mounted on the mount, `null` when nothing is. */
  worn: string | null
  slot: number
  place: "main" | "side"
  /** Level of the player, which opens the attachments a level opens. */
  level: number
  /** The attachments the player bought. */
  owned: readonly string[]
  /** The ROY of the player: `null` until the server has answered. */
  account: SkinAccount | null
  /** Tells the attachment under the pointer, tried on the weapon, or the default of the mount; `null` when the pointer leaves. */
  onTry: (id: string | null) => void
  /** Puts an attachment on the weapon of the class, or takes it off with `null`. */
  onMount: (order: AttachmentOrder) => Promise<ProfileAnswer>
  /** Buys an attachment for ROY; absent, nothing is sold. */
  onBuy?: (attachment: string) => Promise<AttachmentPurchase>
  /** Comes back to the mounts. */
  onBack: () => void
}

const REFUSALS: Readonly<Record<string, string>> = { ...PURCHASE_REFUSALS, owned: "Vous possédez déjà cet accessoire." }

/** What a level opens, as the player reads it. */
const levelOf = ({ unlock }: AttachmentDefinition) => ("level" in unlock ? unlock.level : 0)
/** The price of what ROY buys, `null` for what a level opens. */
const priceOf = ({ unlock }: AttachmentDefinition) => ("price" in unlock ? unlock.price : null)

export const LockerAttachments = ({ weapon, mount, worn, slot, place, level, owned, account, onTry, onMount, onBuy, onBack }: LockerAttachmentsProps) => {
  const list = attachmentsFor(weapon, mount)
  const part = MOUNT_PARTS[mount]
  /** The attachment whose purchase is asked, and what the server answered of the last change. */
  const [asked, setAsked] = useState<string | null>(null)
  const [note, setNote] = useState("")
  const [bought, setBought] = useState<{
    count: number
    name: string
  } | null>(null)
  const askedAttachment = attachmentOf(asked ?? undefined)

  /** Whether the player may mount `attachment` today: their level opens it, or they bought it. */
  const may = (attachment: AttachmentDefinition) => ("level" in attachment.unlock ? attachment.unlock.level <= level : owned.includes(attachment.id))

  const put = async (id: string | null) => {
    const answer = await onMount({ slot, weapon: place, mount, attachment: id })
    setNote(answer === "locked" || answer === "empty" ? classRefusal(answer) : "")
  }

  const pick = (attachment: AttachmentDefinition) => {
    if (attachment.id === worn) return

    const cost = priceOf(attachment)

    if (may(attachment)) {
      void put(attachment.id)
    } else if (cost === null) {
      // What a level opens waits for it.
      setNote(`Cet accessoire s’ouvre au niveau ${new Intl.NumberFormat("fr-FR").format(levelOf(attachment))}.`)
    } else if (onBuy && account?.currency === "roy") {
      // What ROY buys is asked for, where it can be paid.
      setAsked(attachment.id)
    } else {
      setNote(PURCHASE_REFUSALS.failed)
    }
  }

  const buy = async () => {
    const attachment = attachmentOf(asked ?? undefined)
    setAsked(null)

    if (!attachment || !onBuy) return

    const answer = await onBuy(attachment.id)
    setNote(answer === "paid" ? "" : (REFUSALS[answer] ?? ""))

    // Bought, or already theirs: it goes on the weapon at once.
    if (answer === "paid" || answer === "owned") {
      if (answer === "paid") setBought((last) => ({ count: (last?.count ?? 0) + 1, name: attachment.name }))
      void put(attachment.id)
    }
  }

  /** The pointer and the focus tell the weapon what to try; leaving, nothing. */
  const watch = (id: string | null) => ({
    onPointerEnter: () => onTry(id),
    onPointerLeave: () => onTry(null),
    onFocus: () => onTry(id),
    onBlur: () => onTry(null),
  })
  const mounted = (
    <>
      <CheckIcon />
      Monté
    </>
  )

  return (
    <>
      <div className={CHOICES} role="group" aria-label={MOUNT_LABELS[mount]}>
        <AttachmentChoice
          picture={part ? attachmentPicture(weapon, `parts/${part}`) : null}
          name={STANDARD}
          pressed={worn === null}
          {...watch(worn === null ? null : TRIED_DEFAULT)}
          onClick={() => {
            if (worn !== null) void put(null)
          }}
        >
          {worn === null ? mounted : null}
        </AttachmentChoice>
        {list.map((attachment) => {
          const on = attachment.id === worn
          const shut = !may(attachment)
          const cost = priceOf(attachment)

          return (
            <AttachmentChoice
              key={attachment.id}
              picture={attachmentPicture(weapon, `attachments/${attachment.id}`)}
              name={attachment.name}
              pressed={on}
              locked={shut}
              {...watch(attachment.id)}
              onClick={() => pick(attachment)}
            >
              {on ? (
                mounted
              ) : shut ? (
                <>
                  <PadlockIcon />
                  {cost === null ? lockedAt(levelOf(attachment)) : <RoyPrice amount={cost} />}
                </>
              ) : null}
            </AttachmentChoice>
          )
        })}
      </div>
      <div className="attachment-actions flex flex-none flex-col gap-8 px-2 pr-4">
        <Button className="w-full" onClick={onBack}>
          RETOUR
        </Button>
        <p className="wardrobe__note weapon-page__note" role="status">
          {note}
        </p>
      </div>
      {askedAttachment && (
        <ConfirmDialog
          title="Acheter cet accessoire ?"
          message={
            <>
              {askedAttachment.name} : <RoyPrice amount={priceOf(askedAttachment) ?? 0} unit=" ROY" />. Une fois acheté, il va sur l’arme.
            </>
          }
          confirmLabel="ACHETER"
          onConfirm={() => void buy()}
          onCancel={() => setAsked(null)}
        />
      )}
      {bought && <PurchaseAnnouncement key={bought.count} kicker="Casier" title="Achat réussi" detail={bought.name} onDone={() => setBought(null)} />}
    </>
  )
}
