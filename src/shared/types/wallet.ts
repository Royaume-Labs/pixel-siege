/* The player's ROY, the community currency, as the server keeps it. */

export type PaymentResult = "paid" | "insufficient" | "unknown-player" | "unavailable"

/** What the server answers to a purchase: the outcome, and the proof of it. */
export interface Purchase {
  result: PaymentResult
  /** Signed by the server: what a weapon bought shows to be sold back. */
  receipt: string | null
}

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
  /** The same purchase, with the receipt the server signs for it. */
  buy?(
    item: string,
    wave: number,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<Purchase>
  /** Gives back what a purchase cost, against its receipt. */
  refund?(receipt: string): Promise<PaymentResult>
  /**
   * ROY actually paid for a cleared wave, 0 once a safety cap is reached.
   * `kills` says, by kind of zombie, what the player killed in it: the server
   * draws the loot of every kill, 1, 5, 10, and rarely 500.
   */
  reward(wave: number, kills?: Record<string, number>): Promise<number>
}
