import { useCallback, useEffect, useMemo, useState } from "react"
import { ALL_PIECES } from "@/game/data/wardrobe"
import type { WardrobeAccount, WardrobePurchase } from "@/shared/types/wardrobe"

/** What the page needs to dress the soldier with what the player owns. */
export interface WardrobeOwnership {
  /** `null` until the server has answered, or when it sells nothing. */
  account: WardrobeAccount | null
  /** False where no ROY is set: everything is free then, as before the shop. */
  selling: boolean
  /** Pieces the player may wear: bought or free. Every piece where nothing is sold. */
  owned: ReadonlySet<string>
  refresh: () => Promise<void>
  buy: (piece: string) => Promise<WardrobePurchase | "failed">
  /** A whole outfit, with its share off; the server prices it. */
  buyOutfit: (collection: string, number: number) => Promise<WardrobePurchase | "failed">
  /** Takes a skin the player was given: its pieces are theirs from then on. */
  claimGift: (gift: string) => Promise<WardrobePurchase | "failed">
  /** The gifts were said on the home and put off: the home stays quiet about them from then on. */
  seeGifts: () => Promise<void>
}

const json = (body: object) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

/**
 * The pieces of the wardrobe the player owns, as the server tells them:
 * nothing is kept or decided in the browser.
 */
export const useWardrobeAccount = (): WardrobeOwnership => {
  const [account, setAccount] = useState<WardrobeAccount | null>(null)
  const [selling, setSelling] = useState(false)
  const owned = useMemo(() => (selling ? new Set(account?.owned) : ALL_PIECES), [account, selling])

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/wardrobe")

      // No route: a development server without ROY, where everything is free.
      if (response.status === 404) return setSelling(false)

      if (!response.ok) throw new Error(`Status ${response.status}`)

      // A server from before the gifts were said once tells nothing of it: every gift is to say.
      const read = (await response.json()) as WardrobeAccount
      setAccount({ ...read, gifts: read.gifts ?? [], unsaid: read.unsaid ?? read.gifts ?? [] })
      setSelling(true)
    } catch (error) {
      console.error("Cannot read the wardrobe", error)
    }
  }, [])

  /** Orders `body` on `path`; the server alone says what was paid. */
  const order = useCallback(async (path: string, body: object): Promise<WardrobePurchase | "failed"> => {
    try {
      const response = await fetch(path, json(body))

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { result } = (await response.json()) as { result: WardrobePurchase }
      await refresh()
      return result
    } catch (error) {
      console.error("Cannot buy", error)
      return "failed"
    }
  }, [refresh])

  const buy = useCallback((piece: string) => order("/api/wardrobe/purchases", { piece }), [order])
  const buyOutfit = useCallback((collection: string, number: number) => order("/api/wardrobe/outfits", { collection, number }), [order])
  const claimGift = useCallback((gift: string) => order("/api/wardrobe/gifts", { gift }), [order])
  /** Best effort: a server without the route keeps its gifts to say, and the home stays quiet for the visit anyway. */
  const seeGifts = useCallback(async () => {
    try {
      const response = await fetch("/api/wardrobe/gifts/seen", json({}))

      // No route: a development server without ROY.
      if (response.status === 404) return
      if (!response.ok) throw new Error(`Status ${response.status}`)

      await refresh()
    } catch (error) {
      console.error("Cannot put the gifts off", error)
    }
  }, [refresh])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { account, selling, owned, refresh, buy, buyOutfit, claimGift, seeGifts }
}
