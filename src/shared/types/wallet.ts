/* The player's ROY, the community currency, as the server keeps it. */

export type PaymentResult = 'paid' | 'insufficient' | 'unknown-player' | 'unavailable'

export interface Wallet {
  /** False while ROY is not set up: nothing can then be bought or earned. */
  readonly enabled: boolean
  /** `null` while unknown. */
  readonly balance: number | null
  /**
   * Buys `item` during `wave`, as the game knows it: the server counts the
   * waves of the run itself and decides the price. A weapon or an upgrade
   * says which weapon, and at which rarity.
   */
  pay(
    item: string,
    wave: number,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<PaymentResult>
  /** ROY actually paid for a cleared wave, 0 once a safety cap is reached. */
  reward(wave: number): Promise<number>
}
