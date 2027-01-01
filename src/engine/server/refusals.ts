/*
 * What a refusal of the server says, the same words wherever it is shown: the
 * hooks and the components read them, a screen never copies them.
 */

import type { ProfileAnswer } from "@/engine/server/profile"

/** Why the server refused to sell: short of ROY, no ROY account on its side, or anything else and no answer at all. */
export type ShopRefusal = "insufficient" | "unknown-player" | "failed"

/** What the refusals of the boutique say: the crates, the boosts. */
export const SHOP_REFUSALS: Readonly<Record<ShopRefusal, string>> = {
  insufficient: "Pas assez de ROY.",
  "unknown-player": "Aucun compte ROY : connectez-vous d’abord au casino.",
  failed: "La boutique ne répond pas. Réessayez dans un instant.",
}

/** What the refusals of a purchase in two clicks say: the two of the account, and its own for a server that could not answer. */
export const PURCHASE_REFUSALS: Readonly<Record<ShopRefusal, string>> = {
  insufficient: SHOP_REFUSALS.insufficient,
  "unknown-player": SHOP_REFUSALS["unknown-player"],
  failed: "Achat impossible pour le moment.",
}

/** What the refusals of a boost say: the words of the boutique, then the two a boost alone knows. */
export const BOOST_REFUSALS: Readonly<Record<ShopRefusal | "running" | "empty", string>> = {
  ...SHOP_REFUSALS,
  running: "Un boost tourne déjà : attendez la fin de celui-ci.",
  empty: "Vous ne tenez pas ce boost en réserve.",
}

/** Why no level of the workbench was bought: the words of the purchases, then the two of the workbench. */
export const TUNE_REFUSALS: Readonly<Record<ShopRefusal | "maxed" | "locked", string>> = {
  ...PURCHASE_REFUSALS,
  maxed: "Cette arme a atteint son niveau maximum sur ce réglage.",
  locked: "Votre niveau ne permet pas ce réglage.",
}

/** What the refusals of an attachment bought say: the words of the purchases, then the one of an attachment already the player's. */
export const ATTACHMENT_REFUSALS: Readonly<Record<ShopRefusal | "owned", string>> = { ...PURCHASE_REFUSALS, owned: "Vous possédez déjà cet accessoire." }

/** Why the server changed no class, as the player reads it; nothing after a change that went through. */
export const classRefusal = (answer: ProfileAnswer): string =>
  answer === "locked"
    ? "Votre niveau ne permet pas ce changement."
    : answer === "empty"
      ? "Ce slot n’a pas de classe."
      : answer === null
        ? "Ce changement est impossible."
        : ""
