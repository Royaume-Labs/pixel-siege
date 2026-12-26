import { useCallback, useEffect, useState } from 'react'
import type { SkinAccount, SkinPurchase } from '../../shared/types/skins.ts'

const json = (method: string, body: object) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/**
 * The skins of the player, as the server tells them: nothing is kept or
 * decided in the browser.
 */
export function useSkins() {
  /** `null` until the server has answered. */
  const [account, setAccount] = useState<SkinAccount | null>(null)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/skins')
      if (!response.ok) throw new Error(`Status ${response.status}`)
      setAccount((await response.json()) as SkinAccount)
    } catch (error) {
      console.error('Cannot read the skins', error)
    }
  }, [])

  const buy = useCallback(
    async (weapon: string, skin: string): Promise<SkinPurchase | 'failed'> => {
      try {
        const response = await fetch(
          '/api/skins/purchases',
          json('POST', { weapon, skin }),
        )
        if (!response.ok) throw new Error(`Status ${response.status}`)
        const { result } = (await response.json()) as { result: SkinPurchase }
        await refresh()
        return result
      } catch (error) {
        console.error('Cannot buy a skin', error)
        return 'failed'
      }
    },
    [refresh],
  )

  const wear = useCallback(
    async (weapon: string, skin: string) => {
      try {
        const response = await fetch(
          '/api/skins/worn',
          json('PUT', { weapon, skin }),
        )
        if (!response.ok) throw new Error(`Status ${response.status}`)
      } catch (error) {
        console.error('Cannot wear a skin', error)
      }
      await refresh()
    },
    [refresh],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { account, refresh, buy, wear }
}
