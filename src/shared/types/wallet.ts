/* The player's ROY, the community currency, as the server keeps it. */

export type PaymentResult =
  'paid' | 'insufficient' | 'unknown-player' | 'unavailable'

export interface Wallet {
  /** False while ROY is not set up: machines then take run credits. */
  readonly enabled: boolean
  /** `null` while unknown. */
  readonly balance: number | null
  /** Buys `item` at its price of `wave`, both checked by the server. */
  pay(item: string, wave: number): Promise<PaymentResult>
}
