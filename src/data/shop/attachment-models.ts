import { STYLES } from "@/game/weapons/attachments"
import type { AttachmentPlacement } from "@/types/loadout"

/**
 * Where each attachment made for a weapon stands on it, in the frame of the
 * bone it follows, and the parts of the base it hides: what the game read of
 * the delivery, by model of weapon. A weapon left out holds no attachment.
 */
export const ATTACHMENT_MODELS: Readonly<Record<string, Readonly<Record<string, AttachmentPlacement>>>> = Object.fromEntries(
  Object.entries(STYLES).map(([model, { attachments }]) => [model, attachments]),
)
