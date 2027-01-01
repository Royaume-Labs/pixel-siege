/**
 * Whether the balance cannot pay a price. `false` while the balance is
 * unknown: the server decides then, and the way to buy stays open.
 */
export const short = (balance: number | null, price: number) => balance !== null && balance < price
