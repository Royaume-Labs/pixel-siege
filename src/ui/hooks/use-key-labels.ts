import { useEffect, useState } from "react"
import { keyLabel } from "@/ui/key-label"
import type { KeyLayout } from "@/ui/key-label"

interface LayoutKeyboard {
  keyboard?: { getLayoutMap(): Promise<KeyLayout> }
}

/** Where the keys pressed are kept from one visit to the next, by their physical code. */
const LEARNED_KEY = "pixel-siege:key-layout"

/** The keys that print a letter or a figure: the others keep the name of their code. */
const LEARNED = /^(?:Key[A-Z]|Digit\d)$/
const PRINTED = /^[a-zA-Z0-9]$/

/** The keys kept in the storage, `null` when there are none or the storage refuses. */
const kept = (): [string, string][] => {
  try {
    return Object.entries(JSON.parse(window.localStorage.getItem(LEARNED_KEY) ?? "{}")) as [string, string][]
  } catch {
    return []
  }
}

/** Keys pressed, by their physical code, as the keyboard prints them. */
const learned = new Map<string, string>(kept())

/**
 * Names keys as printed on the player's keyboard, where the browser says.
 * The keys pressed are also learnt from their typed character, and kept from
 * one visit to the next: for the browsers that do not expose the layout map,
 * an AZERTY Z would else show as the W of its code.
 */
export const useKeyLabels = () => {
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
    const onKey = (event: KeyboardEvent) => {
      // A key with Alt Gr or a command key prints another character: it says nothing of the layout.
      if (!LEARNED.test(event.code) || !PRINTED.test(event.key) || event.ctrlKey || event.altKey || event.metaKey) return

      const printed = event.key.toUpperCase()

      if (learned.get(event.code) === printed) return

      learned.set(event.code, printed)

      try {
        window.localStorage.setItem(LEARNED_KEY, JSON.stringify(Object.fromEntries(learned)))
      } catch {
        // Storage refused: the keys are kept for the visit.
      }

      setPressed((count) => count + 1)
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [])

  const names: KeyLayout = {
    get: (code: string) => learned.get(code) ?? layout?.get(code),
  }
  return (code: string) => keyLabel(code, names)
}
