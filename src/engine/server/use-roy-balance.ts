/*
 * The ROY the player holds, as the wallet of the server counts them. Nothing
 * is kept here: `null` while the balance cannot be read, and the server then
 * decides alone whether a sale goes through.
 */
import { useCallback, useEffect, useRef, useState } from "react"

export const useRoyBalance = () => {
  /** `null` until the server answered, and while the wallet cannot be read. */
  const [balance, setBalance] = useState<number | null>(null)
  /** True until the server answered once. */
  const [pending, setPending] = useState(true)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/roy/wallet")
      const read = (await response.json().catch(() => null)) as { balance?: number | null } | null

      // A server where ROY is not set up answers nothing usable: each sale is then the server's to allow.
      if (mounted.current) setBalance(response.ok ? (read?.balance ?? null) : null)
    } catch (error) {
      console.error("Cannot read the ROY balance", error)
      if (mounted.current) setBalance(null)
    } finally {
      if (mounted.current) setPending(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { balance, pending, refresh }
}

export type RoyBalance = ReturnType<typeof useRoyBalance>
