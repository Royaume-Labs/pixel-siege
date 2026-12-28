/** What `GET /api/wardrobe` tells the signed-in player. */
export interface WardrobeAccount {
  /** `test` keeps past purchases apart when no ROY key is set: nothing is sold then. */
  currency: "roy" | "test"
  /** `null` while the balance cannot be read. */
  balance: number | null
  /** Ids of the pieces bought; the free ones are not listed. */
  owned: readonly string[]
  /** Skins given to the player and not taken yet, each as `collection:number`. */
  gifts: readonly string[]
  /** Among the gifts, the ones not said on the home yet: said once, then never again. */
  unsaid?: readonly string[]
}

/** What `POST /api/wardrobe/gifts` answers once the skin given is the player's. */
export type WardrobePurchase = "paid" | "owned" | "insufficient" | "unknown-player" | "claimed"
