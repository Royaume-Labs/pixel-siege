import { useEffect, useMemo, useSyncExternalStore } from 'react'

const TOUCH = '(pointer: coarse)'
const PORTRAIT = '(orientation: portrait)'

function subscribe(onChange: () => void) {
  const queries = [TOUCH, PORTRAIT].map((query) => window.matchMedia?.(query))
  queries.forEach((query) => query?.addEventListener('change', onChange))
  return () =>
    queries.forEach((query) => query?.removeEventListener('change', onChange))
}

/** `?touch` shows the touch controls on a computer, to try them. */
function isTouch() {
  return (
    new URLSearchParams(window.location.search).has('touch') ||
    Boolean(window.matchMedia?.(TOUCH).matches)
  )
}

const isPortrait = () => Boolean(window.matchMedia?.(PORTRAIT).matches)

/**
 * Whether the game is played with fingers, and whether it has to be drawn
 * sideways because the phone is held upright. Marks `<html>` for the styles.
 */
export function useTouchScreen() {
  const touch = useSyncExternalStore(subscribe, isTouch)
  const portrait = useSyncExternalStore(subscribe, isPortrait)
  const rotated = touch && portrait

  useEffect(() => {
    const { classList } = document.documentElement
    classList.toggle('touch', touch)
    classList.toggle('rotated', rotated)
  }, [touch, rotated])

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
