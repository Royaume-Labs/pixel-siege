import { useEffect, useMemo, useSyncExternalStore } from "react"

const TOUCH = "(pointer: coarse)"
const PORTRAIT = "(orientation: portrait)"
/** Under this height the screens take their compact layout. */
const PHONE_HEIGHT = 500

const subscribe = (onChange: () => void) => {
  const queries = [TOUCH, PORTRAIT].map((query) => window.matchMedia?.(query))
  queries.forEach((query) => query?.addEventListener("change", onChange))
  window.addEventListener("resize", onChange)
  return () => {
    queries.forEach((query) => query?.removeEventListener("change", onChange))
    window.removeEventListener("resize", onChange)
  }
}

/** `?touch` shows the touch controls on a computer, to try them. */
const isTouch = () => {
  return new URLSearchParams(window.location.search).has("touch") || Boolean(window.matchMedia?.(TOUCH).matches)
}

const isPortrait = () => Boolean(window.matchMedia?.(PORTRAIT).matches)

const isPhone = () => isTouch() && window.innerHeight < PHONE_HEIGHT

/** Whether there is neither keyboard nor mouse to tell the player about. */
export const useIsTouch = () => {
  // Rendered without a window, as in tests: a computer.
  return useSyncExternalStore(subscribe, isTouch, () => false)
}

/** Parts of a run whose taps all go through pointer events. */
const PLAY_AREA = ".touch-controls, .hud"

/**
 * Keeps the page at its size. iOS Safari ignores `user-scalable=no` and can
 * zoom on two quick taps whatever `touch-action` says, and a zoomed run cannot
 * be zoomed back out: the controls take every finger.
 */
export const blockZoom = (page: Document) => {
  const onTouchStart = (event: Event) => {
    if ((event.target as Element).closest?.(PLAY_AREA)) event.preventDefault()
  }
  const onTouchMove = (event: Event) => {
    if ((event as TouchEvent).touches.length > 1) event.preventDefault()
  }
  /** Safari's own pinch event. */
  const onGesture = (event: Event) => {
    event.preventDefault()
  }
  const listeners = [
    ["touchstart", onTouchStart],
    ["touchmove", onTouchMove],
    ["gesturestart", onGesture],
  ] as const

  for (const [type, listener] of listeners) {
    page.addEventListener(type, listener, { passive: false })
  }

  return () => {
    for (const [type, listener] of listeners) {
      page.removeEventListener(type, listener)
    }
  }
}

/**
 * Whether the game is played with fingers, and whether the screen is upright:
 * the player is then asked to turn it. Marks `<html>` for the styles.
 */
export const useTouchScreen = () => {
  const touch = useSyncExternalStore(subscribe, isTouch)
  const upright = useSyncExternalStore(subscribe, isPortrait)
  const portrait = touch && upright
  const phone = useSyncExternalStore(subscribe, isPhone)

  useEffect(() => {
    const { classList } = document.documentElement
    classList.toggle("touch", touch)
    classList.toggle("phone", phone)
  }, [touch, phone])

  useEffect(() => (touch ? blockZoom(document) : undefined), [touch])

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
