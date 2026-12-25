import { useEffect, useMemo, useSyncExternalStore } from 'react'

const TOUCH = '(pointer: coarse)'
const PORTRAIT = '(orientation: portrait)'
/** Under this height the screens take their compact layout. */
const PHONE_HEIGHT = 500

function subscribe(onChange: () => void) {
  const queries = [TOUCH, PORTRAIT].map((query) => window.matchMedia?.(query))
  queries.forEach((query) => query?.addEventListener('change', onChange))
  window.addEventListener('resize', onChange)
  return () => {
    queries.forEach((query) => query?.removeEventListener('change', onChange))
    window.removeEventListener('resize', onChange)
  }
}

/** `?touch` shows the touch controls on a computer, to try them. */
function isTouch() {
  return (
    new URLSearchParams(window.location.search).has('touch') ||
    Boolean(window.matchMedia?.(TOUCH).matches)
  )
}

const isPortrait = () => Boolean(window.matchMedia?.(PORTRAIT).matches)

const isPhone = () => isTouch() && screenSize().height < PHONE_HEIGHT

/** Whether there is neither keyboard nor mouse to tell the player about. */
export function useIsTouch() {
  // Rendered without a window, as in tests: a computer.
  return useSyncExternalStore(subscribe, isTouch, () => false)
}

/** Parts of a run whose taps all go through pointer events. */
const PLAY_AREA = '.touch-controls, .hud'

/**
 * Keeps the page at its size. iOS Safari ignores `user-scalable=no` and can
 * zoom on two quick taps whatever `touch-action` says, and a zoomed run cannot
 * be zoomed back out: the controls take every finger.
 */
export function blockZoom(page: Document) {
  function onTouchStart(event: Event) {
    if ((event.target as Element).closest?.(PLAY_AREA)) event.preventDefault()
  }
  function onTouchMove(event: Event) {
    if ((event as TouchEvent).touches.length > 1) event.preventDefault()
  }
  /** Safari's own pinch event. */
  function onGesture(event: Event) {
    event.preventDefault()
  }
  const listeners = [
    ['touchstart', onTouchStart],
    ['touchmove', onTouchMove],
    ['gesturestart', onGesture],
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
 * Whether the game is played with fingers, and whether it has to be drawn
 * sideways because the phone is held upright. Marks `<html>` for the styles.
 */
export function useTouchScreen() {
  const touch = useSyncExternalStore(subscribe, isTouch)
  const portrait = useSyncExternalStore(subscribe, isPortrait)
  const rotated = touch && portrait
  const phone = useSyncExternalStore(subscribe, isPhone)

  useEffect(() => {
    const { classList } = document.documentElement
    classList.toggle('touch', touch)
    classList.toggle('rotated', rotated)
    classList.toggle('phone', phone)
  }, [touch, rotated, phone])

  useEffect(() => (touch ? blockZoom(document) : undefined), [touch])

  return useMemo(() => ({ touch, rotated }), [touch, rotated])
}

/** Size of the game, which lies sideways on an upright phone. */
export function screenSize() {
  const { innerWidth, innerHeight } = window
  return isTouch() && isPortrait()
    ? { width: innerHeight, height: innerWidth }
    : { width: innerWidth, height: innerHeight }
}

/**
 * Full screen, then landscape where the browser can lock it (not on iOS: the
 * page is rotated instead). Must follow a tap.
 */
export function enterLandscape() {
  const orientation = window.screen.orientation as ScreenOrientation & {
    lock?: (orientation: 'landscape') => Promise<void>
  }
  document.documentElement
    .requestFullscreen?.()
    .then(() => orientation?.lock?.('landscape'))
    .catch(() => {})
}
