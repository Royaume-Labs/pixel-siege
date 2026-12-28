import { useEffect, useState } from 'react'
import { keyLabel } from '@/ui/key-label'
import type { KeyLayout } from '@/ui/key-label'

interface LayoutKeyboard {
  keyboard?: { getLayoutMap(): Promise<KeyLayout> }
}

/** Keys already seen pressed, by their physical code, as their layout prints them. */
const learned = new Map<string, string>()

const LEARNED = /^(?:Key[A-Z]|Digit\d)$/

/**
 * Names keys as printed on the player's keyboard, where the browser says.
 * With `learn`, the keys pressed are also learnt from their typed character,
 * for the browsers that do not expose the layout map (an AZERTY Z shows Z).
 */
export function useKeyLabels(learn = false) {
  const [layout, setLayout] = useState<KeyLayout>()
  const [, setPressed] = useState(0)

  useEffect(() => {
    const { keyboard } = navigator as LayoutKeyboard
    // Refused in some frames: the keys pressed complete it.
    keyboard
      ?.getLayoutMap()
      .then(setLayout)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!learn) return undefined

    const onKey = (event: KeyboardEvent) => {
      if (!LEARNED.test(event.code) || event.key.length !== 1) return

      const printed = event.key.toUpperCase()

      if (learned.get(event.code) === printed) return

      learned.set(event.code, printed)
      setPressed((count) => count + 1)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [learn])

  const names: KeyLayout = {
    get: (code: string) => learned.get(code) ?? layout?.get(code),
  }
  return (code: string) => keyLabel(code, names)
}
