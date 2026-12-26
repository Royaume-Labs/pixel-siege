/* The wallet served by `server/roy.ts`: the API key never reaches here. */
import type { PaymentResult, Wallet } from '../../shared/types/wallet.ts'

interface WalletState {
  enabled?: boolean
  balance?: number | null
}

export class RoyWallet implements Wallet {
  enabled = false
  balance: number | null = null
  #fetch: typeof fetch

  constructor(send: typeof fetch = (input, init) => fetch(input, init)) {
    this.#fetch = send
  }

  /** Reads the balance again: the casino moves it too. */
  async refresh() {
    try {
      const response = await this.#fetch('/api/roy/wallet')

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const state = (await response.json()) as WalletState
      this.enabled = state.enabled === true
      this.balance = state.balance ?? null
    } catch (error) {
      console.error('Cannot read the ROY balance', error)
    }
  }

  async pay(
    item: string,
    wave: number,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<PaymentResult> {
    try {
      const response = await this.#fetch('/api/roy/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, wave, weapon }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { result, balance } = (await response.json()) as {
        result: PaymentResult
        balance: number | null
      }
      this.balance = balance ?? this.balance
      return result
    } catch (error) {
      console.error('Cannot pay in ROY', error)
      return 'unavailable'
    }
  }

  async reward(wave: number) {
    try {
      const response = await this.#fetch('/api/roy/rewards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wave }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { amount, balance } = (await response.json()) as {
        amount: number
        balance: number | null
      }
      this.balance = balance ?? this.balance
      return amount
    } catch (error) {
      console.error('Cannot collect ROY', error)
      return 0
    }
  }
}
