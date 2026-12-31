/*
 * What the fire mods change on a weapon: the trigger it fires with and the
 * recoil of its shots. The tunes are the casier's and stay untouched: with no
 * fire mod mounted, a weapon fires and recoils as its definition says.
 */
import { attachmentOf } from "@/game/weapons/attachment-catalogue"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { CapabilityDescriptor } from "@/game/weapons/types"
/** How a weapon fires: one shot a press, as long as the trigger is held, or in bursts. */
export type FireMode = { type: "tap" } | { type: "automatic" } | {
  type: "burst"
  count: number
}

/** The fire mod mounted on a weapon, `undefined` without one. */
const modOf = (mounted: AttachmentLoadout) => attachmentOf(mounted.fire)?.fire

/** The trigger a weapon fires with, as the combat system reads it: the one its fire mod gives it, else its own. */
export const triggerFor = (own: Readonly<CapabilityDescriptor>, mounted: AttachmentLoadout): Readonly<CapabilityDescriptor> => {
  return modOf(mounted)?.trigger ?? own
}

/** How a weapon fires with a trigger: by its type, a burst by its count. */
export const fireModeOf = (trigger: Readonly<CapabilityDescriptor>): FireMode => {
  if (trigger.type === "burst") return {
    type: "burst",
    count: Number(trigger.count ?? 3),
  }

  return trigger.type === "automatic" ? { type: "automatic" } : { type: "tap" }
}

/** Share of the recoil of a shot fired `sinceShot` seconds after the one before: what the fire mod makes of it, whole without one. */
export const recoilShare = (mounted: AttachmentLoadout, sinceShot: number): number => {
  const { match, recoil } = modOf(mounted) ?? {}

  if (match) return 1 + (sinceShot >= match.after ? match.rested : match.chained)

  return 1 + (recoil ?? 0)
}
