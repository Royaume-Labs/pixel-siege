import { TUNE_LEVELS, TUNES, type TuneStat } from "@/game/data/stations"
import {
  ATTACHMENTS as CATALOGUE,
  ATTACHMENT_MOUNTS as MOUNTS,
  BONE_OF as BONES,
  MOUNT_LABELS as LABELS,
  MOUNT_PARTS as PARTS,
} from "@/game/weapons/attachments"
import type { Attachment, AttachmentMount } from "@/types/loadout"

/*
 * The catalogue of the attachments is the game's, under
 * `src/game/weapons/attachment-catalogue.ts`: the mounts, what the casier
 * calls them, the part of a weapon each replaces, and the twenty-six
 * attachments with what they change and what opens them.
 */

export { TUNE_LEVELS }

/** The mounts of a weapon, in the order the owner lists their categories, which the casier keeps. */
export const ATTACHMENT_MOUNTS: readonly AttachmentMount[] = MOUNTS

/** What the casier calls a mount: the owner's categories, the laser for its two devices. */
export const MOUNT_LABELS: Readonly<Record<AttachmentMount, string>> = LABELS

/** The part of a weapon the attachments of a mount replace, as the model takes it out; `null` where they only add. */
export const MOUNT_PARTS: Readonly<Record<AttachmentMount, string | null>> = PARTS

/** The bone of a weapon a mount follows: the magazine moves with a reload, the others stay on the weapon. */
export const BONE_OF: Readonly<Record<AttachmentMount, "weapon" | "mag">> = BONES

/** The twenty-six attachments of the game, mount by mount in the owner's order. */
export const ATTACHMENTS: readonly Attachment[] = CATALOGUE

const label = (stat: TuneStat) => TUNES[stat].name

/** What the workbench calls each characteristic. */
export const STAT_LABELS: Readonly<Record<TuneStat, string>> = {
  damage: label("damage"),
  accuracy: label("accuracy"),
  magazine: label("magazine"),
  rate: label("rate"),
  reload: label("reload"),
  crit: label("crit"),
  pierce: label("pierce"),
}
