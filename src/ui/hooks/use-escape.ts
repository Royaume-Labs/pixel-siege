import { useEffect } from 'react'

/** Calls `onEscape` when Escape is pressed, while `onEscape` is set. */
export function useEscape(onEscape) {
  useEffect(() => {
    if (!onEscape) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !event.repeat) onEscape()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onEscape])
}
