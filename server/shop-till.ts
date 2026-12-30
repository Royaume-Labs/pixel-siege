/*
 * The payment of the shop, as the crate and the boost buy it: one purchase at
 * a time for a player, the transaction written down before the bank is asked
 * and sent again if the answer is lost, so that the bank applies it once.
 * Nothing is drawn nor given before the bank says `paid`.
 */
import { randomUUID } from "node:crypto"
import type { PaymentResult } from "@/shared/types/wallet"
import type { GameStore } from "./game-store.ts"
import { type Player } from "./profile-player.ts"
import { createRoyBank, type RoyConfig } from "./roy.ts"

export interface Paid {
  result: PaymentResult
  balance: number | null
  /** The transaction the bank knows: what is given is written down with it. */
  transaction: string
}

export function createShopTill(store: GameStore, send: typeof fetch = fetch) {
  const bank = createRoyBank(send)
  /** Players with a purchase under way. */
  const buying = new Set<string>()

  return {
    /** @returns False when the player already has a purchase under way. */
    enter: (player: Player) => {
      if (buying.has(player.key)) return false

      buying.add(player.key)
      return true
    },
    leave: (player: Player) => {
      buying.delete(player.key)
    },
    /**
     * Asks the bank for `price`. A refused payment is forgotten; one whose
     * answer never comes stays written, for the next try to send it again.
     */
    pay: async (roy: RoyConfig, player: Player, key: string, price: number, reason: string): Promise<Paid> => {
      const open = await store.shopOrder(player.key)

      const transaction = open?.key === key ? open.transaction : randomUUID()

      await store.shopRememberOrder(player.key, key, transaction)

      const outcome = await bank.pay(roy, player.discordId!, price, reason, transaction)

      if (outcome.result !== "paid") await store.shopForgetOrder(player.key)
      return { ...outcome, transaction }
    },
  }
}

export type ShopTill = ReturnType<typeof createShopTill>
