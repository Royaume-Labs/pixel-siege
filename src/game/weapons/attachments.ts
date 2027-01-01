/*
 * What is mounted on a weapon: the loadout a class holds, a save keeps and a
 * row of the world carries, and what the mounted attachments add to the
 * levels of workbench. The catalogue of the attachments is in
 * `attachment-catalogue.ts`, what each weapon holds in `attachment-styles.ts`;
 * both are exported here for the game, the server and the tools to import.
 */
import { ATTACHMENT_MOUNTS, attachmentOf, type AttachmentMount } from "@/game/weapons/attachment-catalogue"
import type { Tunes, TuneStat } from "@/game/data/stations"

export {
  ATTACHMENTS,
  attachmentsAt,
  ATTACHMENT_MOUNTS,
  attachmentOf,
  BONE_OF,
  familyOf,
  fitsWeapon,
  MOUNT_LABELS,
  MOUNT_PARTS,
  type AttachmentDefinition,
  type AttachmentId,
  type AttachmentMount,
  type FireMod,
  type WeaponFamily,
} from "@/game/weapons/attachment-catalogue"
export {
  aimOf,
  ATTACHMENT_PALETTE,
  ATTACHMENT_PICTURES,
  attachmentsFor,
  attachmentsOf,
  mountsOf,
  STYLES,
  styleOfWeapon,
  type AttachmentPicture,
  type Placed,
  type WeaponStyle,
} from "@/game/weapons/attachment-styles"
/** What is mounted on a weapon, by mount; what a class holds and a save keeps. */
export type AttachmentLoadout = Readonly<Partial<Record<AttachmentMount, string>>>
/**
 * The attachments mounted as one short line, `muzzle:suppressor,side:laser`,
 * in the order of the row: what a row of the world carries and what a view
 * keeps a model by. Empty when none.
 */
export const attachmentsKey = (mounted: AttachmentLoadout | undefined): string =>
  ATTACHMENT_MOUNTS.flatMap((mount) => (mounted?.[mount] ? [`${mount}:${mounted[mount]}`] : [])).join(",")

/** The line of `attachmentsKey` back, `null` when it is not one. */
export const attachmentsBack = (line: string): AttachmentLoadout | null => {
  if (!line) return {}

  const loadout: Partial<Record<AttachmentMount, string>> = {}

  for (const part of line.split(",")) {
    const [mount, id] = part.split(":")
    const attachment = attachmentOf(id)

    if (!ATTACHMENT_MOUNTS.includes(mount as AttachmentMount) || !attachment || attachment.mount !== mount) return null

    loadout[mount as AttachmentMount] = id!
  }

  return loadout
}

/** What the mounted attachments add to the levels of workbench, by characteristic. */
export const attachmentTunes = (mounted: AttachmentLoadout | undefined): Tunes => {
  const added: Tunes = {}

  for (const id of Object.values(mounted ?? {})) {
    const attachment = attachmentOf(id)

    if (!attachment) continue

    for (const [stat, level] of Object.entries(attachment.effects) as [TuneStat, number][]) added[stat] = (added[stat] ?? 0) + level
  }

  return added
}

/**
 * The characteristics of a weapon as it fights: its levels of workbench and
 * what its attachments add. The levels alone when nothing is mounted.
 */
export const withAttachments = (tunes: Tunes | undefined, mounted: AttachmentLoadout | undefined): Tunes => {
  const added = attachmentTunes(mounted)

  if (!Object.keys(added).length) return tunes ?? {}

  const fought: Tunes = { ...tunes }

  for (const [stat, level] of Object.entries(added) as [TuneStat, number][]) fought[stat] = (fought[stat] ?? 0) + level

  return fought
}
