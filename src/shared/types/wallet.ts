/* The player's ROY, the community currency, as the server keeps it. */

export type PaymentResult =
  'paid' | 'insufficient' | 'limit' | 'unknown-player' | 'unavailable'

export interface Wallet {
  /** False while ROY is not set up: machines then take fictive ROY. */
  readonly enabled: boolean
  /** `null` while unknown. */
  readonly balance: number | null
  /**
   * Buys `item` during `wave`; the server decides the price. A weapon or an
   * upgrade says which weapon, and at which rarity.
   */
  pay(
    item: string,
    wave: number,
    weapon?: { id: string; rarity: number },
  ): Promise<PaymentResult>
}
