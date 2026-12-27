/** What `GET /api/wardrobe` tells the signed-in player. */
export interface WardrobeAccount {
  /** `test` keeps past purchases apart when no ROY key is set: nothing is sold then. */
  currency: 'roy' | 'test'
  /** `null` while the balance cannot be read. */
  balance: number | null
  /** Ids of the pieces bought; the free ones are not listed. */
  owned: readonly string[]
}

export type WardrobePurchase = 'paid' | 'owned' | 'insufficient' | 'unknown-player'
