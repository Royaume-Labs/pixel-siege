/* The wallet served by `server/roy.ts`: the API key never reaches here. */
import type { PaymentResult, Purchase, Wallet } from "@/shared/types/wallet"

interface WalletState {
  enabled?: boolean
  balance?: number | null
}

export class RoyWallet implements Wallet {
  #enabled = false
  /** Shut for a run of the tools of development: the server is then asked nothing, paid, bought, refunded or rewarded, until it is opened again. */
  #closed = false
  balance: number | null = null
  #fetch: typeof fetch

  constructor(send: typeof fetch = (input, init) => fetch(input, init)) {
    this.#fetch = send
  }

  /** False while ROY is not set up or the wallet is closed: nothing can then be bought or earned. */
  get enabled() {
    return this.#enabled && !this.#closed
  }

  /** Shuts the wallet, for a run of the tools of development: nothing in it reaches the server in ROY. */
  close() {
    this.#closed = true
  }

  /** Opens the wallet `close()` shut. */
  open() {
    this.#closed = false
  }

  /** Reads the balance again: the casino moves it too. */
  async refresh() {
    try {
      const response = await this.#fetch("/api/roy/wallet")

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const state = (await response.json()) as WalletState
      this.#enabled = state.enabled === true
      this.balance = state.balance ?? null
    } catch (error) {
      console.error("Cannot read the ROY balance", error)
    }
  }

  pay(
    item: string,
    wave: number,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<PaymentResult> {
    return this.buy(item, wave, weapon).then((purchase) => purchase.result)
  }

  async buy(
    item: string,
    wave: number,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<Purchase> {
    if (this.#closed) return { result: "unavailable", receipt: null }

    try {
      const response = await this.#fetch("/api/roy/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, wave, weapon }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { result, balance, receipt } = (await response.json()) as {
        result: PaymentResult
        balance: number | null
        receipt?: string | null
      }
      this.balance = balance ?? this.balance
      return {
        result,
        receipt: typeof receipt === "string" ? receipt : null,
      }
    } catch (error) {
      console.error("Cannot pay in ROY", error)
      return { result: "unavailable", receipt: null }
    }
  }

  async refund(receipt: string): Promise<PaymentResult> {
    if (this.#closed) return "unavailable"

    try {
      const response = await this.#fetch("/api/roy/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receipt }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { result, balance } = (await response.json()) as {
        result: PaymentResult
        balance: number | null
      }
      this.balance = balance ?? this.balance
      return result
    } catch (error) {
      console.error("Cannot be paid back in ROY", error)
      return "unavailable"
    }
  }

  async reward(wave: number, kills: Record<string, number> = {}) {
    if (this.#closed) return 0

    try {
      const response = await this.#fetch("/api/roy/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wave, kills }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { amount, balance } = (await response.json()) as {
        amount: number
        balance: number | null
      }
      this.balance = balance ?? this.balance
      return amount
    } catch (error) {
      console.error("Cannot collect ROY", error)
      return 0
    }
  }
}
