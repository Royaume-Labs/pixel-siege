import { useEffect, useRef } from "react"

/** Calls `onEscape` when Escape is pressed, while `onEscape` is set. */
export const useEscape = (onEscape: (() => void) | undefined) => {
  useEffect(() => {
    if (!onEscape) return undefined

    // Narrowed for the closure below.
    const escape: () => void = onEscape
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.repeat) escape()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onEscape])
}

/**
 * Same on the release of the key, for what asks the pointer lock back: a lock
 * granted while Escape is still down is taken away by that very press.
 */
export const useEscapeRelease = (onEscape: (() => void) | undefined) => {
  // A ref: the run renders between the press and the release.
  const latest = useRef(onEscape)

  useEffect(() => {
    latest.current = onEscape
  })

  const active = !!onEscape
  useEffect(() => {
    if (!active) return undefined

    // The release of the press that opened the screen does not count.
    let pressed = false
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.repeat) pressed = true
    }
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !pressed) return

      pressed = false
      latest.current?.()
    }
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [active])
}
