import { useEffect } from 'react'

/** Calls `onEscape` when Escape is pressed, while `onEscape` is set. */
export function useEscape(onEscape: unknown) {
  useEffect(() => {
    if (!onEscape) return undefined

    function handleKeyDown(event: { key: string; repeat: any }) {
      if (event.key === 'Escape' && !event.repeat) onEscape()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onEscape])
}
