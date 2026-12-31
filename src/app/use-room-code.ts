import { useEffect, useRef } from "react"

/**
 * A room said by the Discord bot brings its code in the address: it is joined
 * at once, once, and the address is cleared so that a refresh does not rejoin.
 */
export const useRoomCode = (join: (code: string) => Promise<boolean>) => {
  const joined = useRef(false)

  useEffect(() => {
    if (joined.current) return

    joined.current = true

    const code = new URLSearchParams(window.location.search).get("code")

    if (!code || !/^[A-Z2-9]{5}$/i.test(code)) return
    // The link must not rejoin on every refresh.
    window.history.replaceState(null, "", window.location.pathname)
    void join(code.toUpperCase())
  }, [join])
}
