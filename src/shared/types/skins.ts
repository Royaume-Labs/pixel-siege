import type { SkinLoadout } from '../../game/data/skins.ts'

/** What `GET /api/skins` tells the signed-in player. */
export interface SkinAccount {
  /** `test` ROY are fictive: no ROY key is set on the server. */
  currency: 'roy' | 'test'
  /** `null` while the balance cannot be read. */
  balance: number | null
  /** `weapon:skin` of every skin bought, `*:skin` for a universal one. */
  owned: readonly string[]
  equipped: SkinLoadout
}

export type SkinPurchase = 'paid' | 'owned' | 'insufficient' | 'unknown-player'
