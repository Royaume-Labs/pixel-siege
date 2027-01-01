import { useMemo, useSyncExternalStore } from "react"

const TOUCH = "(pointer: coarse)"
const PORTRAIT = "(orientation: portrait)"

const subscribe = (onChange: () => void) => {
  const queries = [TOUCH, PORTRAIT].map((query) => window.matchMedia?.(query))
  queries.forEach((query) => query?.addEventListener("change", onChange))
  return () => {
    queries.forEach((query) => query?.removeEventListener("change", onChange))
  }
}

/** `?touch` shows the fingers on a computer, to try them. */
const isTouch = () => {
  return new URLSearchParams(window.location.search).has("touch") || Boolean(window.matchMedia?.(TOUCH).matches)
}

const isPortrait = () => Boolean(window.matchMedia?.(PORTRAIT).matches)

/**
 * Whether the game is played with fingers, and whether the screen is upright:
 * the run waits under an upright one.
 */
export const useTouchScreen = () => {
  const touch = useSyncExternalStore(subscribe, isTouch)
  const upright = useSyncExternalStore(subscribe, isPortrait)
  const portrait = touch && upright

  return useMemo(() => ({ touch, portrait }), [touch, portrait])
}

/**
 * Full screen, then landscape where the browser can lock it (not on iOS: the
 * player turns the phone). Must follow a tap.
 */
export const enterLandscape = () => {
  const orientation = window.screen.orientation as ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void> }
  document.documentElement
    .requestFullscreen?.()
    .then(() => orientation?.lock?.("landscape"))
    .catch(() => {})
}
