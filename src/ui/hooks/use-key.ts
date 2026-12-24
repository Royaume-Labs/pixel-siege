import { useEffect } from 'react'

/**
 * Calls `onPress` when the key of `code` is pressed outside a text field,
 * while `onPress` is set.
 */
export function useKey(code: string, onPress: (() => void) | undefined) {
  useEffect(() => {
    if (!onPress) return undefined

    // Narrowed for the closure below.
    const press: () => void = onPress
    function handleKeyDown(event: KeyboardEvent) {
      const typing = (event.target as Element | null)?.tagName === 'INPUT'
      if (event.code !== code || event.repeat || typing) return
      // The key must not be typed into the field it opens.
      event.preventDefault()
      press()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [code, onPress])
}
