import { useCallback, useState } from "react"
import { keep, kept } from "@/ui/hooks/browser-store"

/** What was put off, as the gifts were when it was: another gift is said again. */
export const GIFT_LATER = "pixel-siege:gift-later"

/**
 * Whether to say the skins given on the home: until they are taken, or put
 * off until the next visit.
 */
export const useGiftNotice = (gifts: readonly string[]) => {
  const given = gifts.join(" ")
  const [putOff, setPutOff] = useState(() => kept(window.sessionStorage, GIFT_LATER))

  const later = useCallback(() => {
    keep(window.sessionStorage, GIFT_LATER, given)
    setPutOff(given)
  }, [given])

  return {
    show: given !== "" && given !== putOff,
    later,
  }
}
