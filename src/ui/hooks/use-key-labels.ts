import { useEffect, useState } from 'react'
import { keyLabel } from '../key-label.ts'
import type { KeyLayout } from '../key-label.ts'

interface LayoutKeyboard {
  keyboard?: {
    getLayoutMap(): Promise<KeyLayout>
  }
}

/** Names keys as printed on the player's keyboard, where the browser says. */
export function useKeyLabels() {
  const [layout, setLayout] = useState<KeyLayout>()
  useEffect(() => {
    const { keyboard } = navigator as LayoutKeyboard
    // Refused in some frames: the QWERTY names then.
    keyboard
      ?.getLayoutMap()
      .then(setLayout)
      .catch(() => {})
  }, [])
  return (code: string) => keyLabel(code, layout)
}
