import { useCallback, useEffect, useMemo, useState } from 'react'
import { ALL_PIECES } from '../../game/data/wardrobe.ts'
import type { WardrobeAccount, WardrobePurchase } from '../../shared/types/wardrobe.ts'

/** What the page needs to dress the soldier with what the player owns. */
export interface WardrobeOwnership {
  /** `null` until the server has answered, or when it sells nothing. */
  account: WardrobeAccount | null
  /** False where no ROY is set: everything is free then, as before the shop. */
  selling: boolean
  /** Pieces the player may wear: bought or free. Every piece where nothing is sold. */
  owned: ReadonlySet<string>
  refresh: () => Promise<void>
  buy: (piece: string) => Promise<WardrobePurchase | 'failed'>
}

/**
 * The pieces of the wardrobe the player owns, as the server tells them:
 * nothing is kept or decided in the browser.
 */
export function useWardrobeAccount(): WardrobeOwnership {
  const [account, setAccount] = useState<WardrobeAccount | null>(null)
  const [selling, setSelling] = useState(false)
  const owned = useMemo(() => (selling ? new Set(account?.owned) : ALL_PIECES), [account, selling])

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/wardrobe')

      // No route: a development server without ROY, where everything is free.
      if (response.status === 404) return setSelling(false)

      if (!response.ok) throw new Error(`Status ${response.status}`)

      setAccount((await response.json()) as WardrobeAccount)
      setSelling(true)
    } catch (error) {
      console.error('Cannot read the wardrobe', error)
    }
  }, [])

  const buy = useCallback(async (piece: string): Promise<WardrobePurchase | 'failed'> => {
    try {
      const response = await fetch('/api/wardrobe/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ piece }),
      })

      if (!response.ok) throw new Error(`Status ${response.status}`)

      const { result } = (await response.json()) as { result: WardrobePurchase }
      await refresh()
      return result
    } catch (error) {
      console.error('Cannot buy a piece', error)
      return 'failed'
    }
  }, [refresh])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { account, selling, owned, refresh, buy }
}
