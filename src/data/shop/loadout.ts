import type { Attachment, AttachmentLoadout, AttachmentMount, FireMod, TuneStat, Tunes } from "@/types/loadout"
import type { Arm } from "@/types/shop"
import type { ClassKit } from "@/data/classes"
import { ARMS } from "@/data/shop/arms"
import { ATTACHMENTS, ATTACHMENT_MOUNTS } from "@/data/shop/attachments"
import { ATTACHMENT_MODELS } from "@/data/shop/attachment-models"

/** The attachment an id names, `undefined` for any other name. */
export const attachmentOf = (id: string | undefined): Attachment | undefined => ATTACHMENTS.find((attachment) => attachment.id === id)

export interface MountOptions {
  mount: AttachmentMount
  options: readonly Attachment[]
}

/** The attachments made for the model of a weapon, mount by mount in the order of the casier; a mount nothing was made for is left out. */
export const mountsOf = (model: string): readonly MountOptions[] =>
  ATTACHMENT_MOUNTS.flatMap((mount) => {
    const options = Object.keys(ATTACHMENT_MODELS[model] ?? {})
      .flatMap((id) => attachmentOf(id) ?? [])
      .filter((attachment) => attachment.mount === mount)
    return options.length ? [{ mount, options }] : []
  })

/** What the mounted attachments add to the levels of the weapon, by characteristic. */
export const tunesOf = (mounted: AttachmentLoadout | undefined): Tunes => {
  const added: Partial<Record<TuneStat, number>> = {}
  for (const id of Object.values(mounted ?? {})) {
    const attachment = attachmentOf(id)
    if (!attachment) continue
    for (const [stat, level] of Object.entries(attachment.effects)) added[stat as TuneStat] = (added[stat as TuneStat] ?? 0) + (level ?? 0)
  }
  return added
}

/** Where an attachment stands on the model it was made for; `undefined` where the weapon holds none such. */
export const placementOf = (model: string, id: string) => ATTACHMENT_MODELS[model]?.[id]

/** The picture of an attachment, as the game drew it on the weapon it was made for. */
export const attachmentPicture = (model: string, id: string) => `/assets/pictures/attachments/${model}/attachments/${id}.png`

/** Whether the player may mount an attachment: the level reached, or bought once for every weapon it is made for. */
export const attachmentOpen = (attachment: Attachment, level: number, owned: readonly string[]) =>
  "level" in attachment.unlock ? attachment.unlock.level <= level : owned.includes(attachment.id)

/** What it takes to open an attachment, as the casier says it. */
export const unlockLabel = (attachment: Attachment) => ("level" in attachment.unlock ? `Niveau ${attachment.unlock.level}` : `${attachment.unlock.price} ROY`)

/** What a fire mod does, a line a change: the trigger it gives, and the recoil it takes off or adds. */
export const fireLines = (fire: FireMod): readonly string[] => {
  const lines: string[] = []
  if (fire.trigger?.type === "burst") lines.push(`Rafale de ${fire.trigger.count}`)
  else if (fire.trigger?.type === "automatic") lines.push("Tir automatique tant qu'on tient la détente")
  else if (fire.match) lines.push("Le tir posé part sans un sursaut")
  if (fire.recoil) lines.push(`Recul ${fire.recoil < 0 ? "en moins" : "en plus"} de ${Math.round(Math.abs(fire.recoil) * 100)} %`)
  return lines
}

/** The weapons of a class as the arms of the game know them: the model they take, and what their skin costs by. */
export const armsOf = (kit: ClassKit): readonly (Arm | undefined)[] => [
  ARMS.find((arm) => arm.id === kit.main.id),
  ARMS.find((arm) => arm.id === kit.side.id),
]
