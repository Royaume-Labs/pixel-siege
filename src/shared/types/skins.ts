/** Skin worn on each weapon, by weapon id; the common one is left out. */
export type SkinLoadout = Readonly<Record<string, string>>

/** What `GET /api/skins` tells the signed-in player. */
export interface SkinAccount {
  /** `test` keeps past purchases apart when no ROY key is set: nothing is sold then. */
  currency: "roy" | "test"
  /** `null` while the balance cannot be read. */
  balance: number | null
  /** `weapon:skin` of every skin bought, `*:skin` for a universal one. */
  owned: readonly string[]
  equipped: SkinLoadout
}

export type SkinPurchase = "paid" | "owned" | "insufficient" | "unknown-player"
