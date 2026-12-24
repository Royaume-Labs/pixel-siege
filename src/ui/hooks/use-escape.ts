import { useEffect } from 'react'

/** Calls `onEscape` when Escape is pressed, while `onEscape` is set. */
export function useEscape(onEscape: (() => void) | undefined) {
  useEffect(() => {
    if (!onEscape) return undefined

    // Narrowed for the closure below.
    const escape: () => void = onEscape
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.repeat) escape()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onEscape])
}
