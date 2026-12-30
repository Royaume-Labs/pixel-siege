/*
 * The list of the mounts of a weapon, on the left of its tab of attachments:
 * a line a mount, with the picture and the name of what is mounted on it, or
 * an empty frame; the way into the attachments of that mount.
 */
import { attachmentOf, MOUNT_LABELS, mountsOf, type AttachmentLoadout, type AttachmentMount } from "@/game/weapons/attachments"
import { attachmentPicture } from "@/game/data/attachment-pictures"
import { AttachmentChoice } from "@/ui/components/attachment-choice"

export interface LockerMountsProps {
  weapon: string
  /** What is mounted on the weapon, by mount. */
  worn: AttachmentLoadout
  /** Opens the list of the attachments of a mount. */
  onOpen: (mount: AttachmentMount) => void
}

const EMPTY = "Vide"

/** The list of the lines of a mount or of an attachment: a column that scrolls inside itself when they are many. */
export const CHOICES = "attachment-list flex min-h-0 flex-col gap-8 overflow-y-auto pt-2 pr-4 pb-4 pl-2"

export const LockerMounts = ({ weapon, worn, onOpen }: LockerMountsProps) => (
  <div className={CHOICES} role="group" aria-label="Emplacements d’accessoires">
    {mountsOf(weapon).map((mount) => {
      const attachment = attachmentOf(worn[mount])

      return (
        <AttachmentChoice
          key={mount}
          picture={attachment ? attachmentPicture(weapon, `attachments/${attachment.id}`) : null}
          name={MOUNT_LABELS[mount]}
          said="body"
          onClick={() => onOpen(mount)}
        >
          {attachment?.name ?? EMPTY}
        </AttachmentChoice>
      )
    })}
  </div>
)
