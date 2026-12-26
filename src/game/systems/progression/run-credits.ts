/** Fictive ROY a kill is worth. */
const ROY_PER_KILL = 10

/**
 * The fictive ROY of a run, which pay the stations while the casino API is not
 * set up. Each kill of the run earns some, so every player of a session earns
 * alike and spends their own.
 */
export class RunCredits {
  /** Paid out so far; a resumed game has already spent some. */
  spent = 0
  readonly #kills: () => number

  constructor(kills: () => number) {
    this.#kills = kills
  }

  get balance() {
    return this.#kills() * ROY_PER_KILL - this.spent
  }

  /** @returns False when there is not enough left. */
  pay(price: number): boolean {
    if (this.balance < price) return false

    this.spent += price
    return true
  }

  earn(amount: number) {
    this.spent -= amount
  }
}
