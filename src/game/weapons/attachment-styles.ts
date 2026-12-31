/*
 * What each weapon holds in its own style, as `tools/weapons/import-attachments.ts`
 * read its delivery under `art/weapons/<weapon>/`: the parts of the base an
 * attachment may hide, the attachments made for it and where each stands on
 * it, in `src/game/data/attachment-models.json`. A weapon with nothing there
 * has no attachments yet, and its model is whole.
 */
import catalogue from "@/game/data/attachment-models.json" with { type: "json" }
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { ATTACHMENTS, ATTACHMENT_MOUNTS, type AttachmentDefinition, type AttachmentMount } from "@/game/weapons/attachment-catalogue"
import { deepFreeze } from "@/shared/utils/deep-freeze"
/** Where a part or an attachment stands on the bone it follows, in the frame of that bone. */
export interface Placed {
  at: readonly [number, number, number]
  /** A turn about its place, as a quaternion `[x, y, z, w]`; the identity when absent. */
  turn?: readonly [number, number, number, number]
  on: "weapon" | "mag"
}

/** What a weapon holds in its own style, as the tool read it under `art/weapons/`. */
export interface WeaponStyle {
  /** The parts of its base an attachment may hide, by id, with the mount each belongs to. */
  parts: Readonly<Record<string, Placed & { mount: AttachmentMount }>>
  /**
   * The attachments made for it, by id, and the parts each one hides. A
   * barrel says too, in `muzzle`, where the piece on the muzzle then stands:
   * it takes that place, or a short barrel would leave the cap floating
   * ahead of it and a long one bury it in the barrel.
   */
  attachments: Readonly<
    Record<
      string,
      Placed & {
        hides: readonly string[]
        muzzle?: { at: readonly [number, number, number] }
      }
    >
  >
}

/** The file as the tool writes it: a place is three numbers, a turn four, absent when there is none. */
interface Delivery {
  palette: Record<string, string>
  weapons: Record<
    string,
    {
      parts: Record<
        string,
        {
          at: number[]
          turn?: number[]
          on: "weapon" | "mag"
          mount: AttachmentMount
        }
      >
      attachments: Record<
        string,
        {
          at: number[]
          turn?: number[]
          on: "weapon" | "mag"
          hides: string[]
          muzzle?: { at: number[] }
        }
      >
    }
  >
}

const delivery = catalogue as unknown as Delivery

const REST: readonly [number, number, number, number] = [0, 0, 0, 1]

/** A place as three numbers, a turn as four and a barrel's muzzle as three, however long the file writes them; the rest of the entry kept. */
const placed = <
  T extends {
    at: number[]
    turn?: number[]
    on: "weapon" | "mag"
    muzzle?: { at: number[] }
  },
>({
  at,
  turn,
  muzzle,
  ...rest
}: T): Omit<T, "at" | "turn" | "muzzle"> & Placed & { muzzle?: { at: readonly [number, number, number] } } => {
  return {
    ...rest,
    at: [at[0]!, at[1]!, at[2]!],
    turn: turn ? [turn[0]!, turn[1]!, turn[2]!, turn[3]!] : REST,
    ...(muzzle
      ? {
          muzzle: {
            at: [muzzle.at[0]!, muzzle.at[1]!, muzzle.at[2]!],
          },
        }
      : {}),
  }
}

/**
 * What each weapon holds in its own style, by the name of its model: a
 * weapon left out has no attachments yet, and its model is whole.
 */
export const STYLES: Readonly<Record<string, WeaponStyle>> = deepFreeze(
  Object.fromEntries(
    Object.entries(delivery.weapons).map(([model, { parts, attachments }]) => [
      model,
      {
        parts: Object.fromEntries(Object.entries(parts).map(([id, entry]) => [id, placed(entry)])),
        attachments: Object.fromEntries(Object.entries(attachments).map(([id, entry]) => [id, placed(entry)])),
      },
    ]),
  ),
)

/** The colours the attachments are painted with, by role: a skin recolours them through its table. */
export const ATTACHMENT_PALETTE: Readonly<Record<string, string>> = deepFreeze(delivery.palette)

/** A picture of what a mount of a redone weapon holds: a part of its base, the default of its mount, or an attachment made for it. */
export interface AttachmentPicture {
  weapon: string
  id: string
  /** Its model under the weapon's folder, as the game serves it and as `?pictures` files its picture. */
  file: string
}

/** Every picture the page `?pictures` draws: the parts of every redone weapon and the attachments it holds, filed as the models are. */
export const ATTACHMENT_PICTURES: readonly AttachmentPicture[] = deepFreeze(
  Object.entries(KINGDOM_ARMS).flatMap(([weapon, { model }]) => {
    const style = STYLES[model]
    if (!style) return []

    return (["parts", "attachments"] as const).flatMap((kind) => Object.keys(style[kind]).map((id) => ({ weapon, id, file: `${kind}/${id}` })))
  }),
)

/** The style of the model of a weapon, `undefined` for one not redone with its parts, or out of play. */
export const styleOfWeapon = (weapon: string) => {
  const model = KINGDOM_ARMS[weapon]?.model
  return model ? STYLES[model] : undefined
}

/** The attachments a weapon holds in its own style, in the order of the catalogue; none for a weapon not redone. */
export const attachmentsOf = (weapon: string): readonly AttachmentDefinition[] => {
  const made = styleOfWeapon(weapon)?.attachments
  return made ? ATTACHMENTS.filter(({ id }) => Object.hasOwn(made, id)) : []
}

/** The mounts a weapon shows in the casier: those with an attachment made for it, in the order of the row. */
export const mountsOf = (weapon: string): readonly AttachmentMount[] =>
  ATTACHMENT_MOUNTS.filter((mount) => attachmentsOf(weapon).some(({ mount: at }) => at === mount))

/** The attachments a weapon takes on one of its mounts, in the order of the catalogue. */
export const attachmentsFor = (weapon: string, mount: AttachmentMount): readonly AttachmentDefinition[] =>
  attachmentsOf(weapon).filter(({ mount: at }) => at === mount)

/** Where to zoom on a mount of a weapon: its part when the base has one there, else the first attachment made for it; `undefined` for a mount it has not. */
export const aimOf = (weapon: string, mount: AttachmentMount | null): Placed | undefined => {
  const style = styleOfWeapon(weapon)

  if (!style || !mount) return undefined

  const part = Object.values(style.parts).find((entry) => entry.mount === mount)
  const first = attachmentsFor(weapon, mount)[0]
  return part ?? (first && style.attachments[first.id])
}
