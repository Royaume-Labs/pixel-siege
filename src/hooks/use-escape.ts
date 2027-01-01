import { useEffect } from "react"

/** The overlays open above the pages, outermost last: a dialog, a menu, the opening of a crate. */
const overlays: symbol[] = []

export const pushOverlay = (id: symbol) => {
  overlays.push(id)
}

export const popOverlay = (id: symbol) => {
  const at = overlays.lastIndexOf(id)
  if (at >= 0) overlays.splice(at, 1)
}

export const hasOverlay = () => overlays.length > 0

/** How many overlays stand open, other than the one asking: a dialog over a menu, for it to let the key go. */
export const overlaysExcept = (id: symbol) => overlays.filter((open) => open !== id).length

/** Calls `onEscape` on the Escape key, unless an overlay took the key, or a control under the pointer. */
export const useEscape = (onEscape: (() => void) | undefined) => {
  useEffect(() => {
    if (!onEscape) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || hasOverlay()) return
      onEscape()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [onEscape])
}
