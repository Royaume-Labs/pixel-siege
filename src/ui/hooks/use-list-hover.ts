/*
 * One live canvas for a list of cards: laid over the picture of the card
 * under the pointer, there the game draws what the card shows; the card
 * shows its own picture again when the pointer leaves. The canvas belongs
 * to the list, which clips it: nothing drawn leaves its card, nor the list.
 */
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type HTMLAttributes, type PointerEvent, type RefObject } from "react"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { useTurntable } from "@/ui/hooks/use-turntable"

/** The card under the pointer, and where its picture is in the list. */
interface Over {
  key: string
  style: CSSProperties
}

/** The picture of a preview is asked once it exists, not as it opens. */
const nothing = () => undefined

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true

/** Where the canvas goes in `list` for the picture `box`: the box itself, or the square contained in it, where the files and the live soldier are framed alike. */
const placed = (list: HTMLElement, box: DOMRect, square: boolean): CSSProperties => {
  const root = list.getBoundingClientRect()
  const side = Math.min(box.width, box.height)
  const width = square ? side : box.width
  const height = square ? side : box.height

  return {
    left: box.left - root.left + list.scrollLeft + (box.width - width) / 2,
    top: box.top - root.top + list.scrollTop + (box.height - height) / 2,
    width,
    height,
  }
}

/**
 * The hovers of a list of cards. `picture` is what holds the picture in a
 * card: the canvas takes its exact place, never the name nor a tag. `draw`
 * shows on the preview what the card of `key` shows.
 */
export const useListHover = <T extends { dispose(): void }>(
  list: RefObject<HTMLElement | null>,
  /** Absent, the cards keep their picture. */
  create: ((canvas: HTMLCanvasElement) => Promise<T>) | undefined,
  picture: string,
  fit: "box" | "square",
  draw: (preview: T, key: string) => void,
) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [over, setOver] = useState<Over | null>(null)
  const { preview, failed } = useLivePreview(create, canvas, nothing)
  const live = over !== null && preview !== null && !failed && !reducedMotion()
  const key = over?.key
  // The caller's `draw` of the moment, read by what lasts: set once the render is committed.
  const latest = useRef(draw)
  useEffect(() => {
    latest.current = draw
  })
  const shown = (preview: T, key: string) => latest.current(preview, key)

  useTurntable(live, () => shown(preview!, key!))

  useEffect(() => {
    if (live && key) shown(preview!, key)
  }, [preview, live, key])

  /** On the card showing `key`: the canvas comes over its picture while the pointer stays, which gives way. */
  const watch = (
    key: string,
  ): HTMLAttributes<HTMLElement> & {
    "data-hover": string
    "data-live"?: string
  } => {
    const place = (card: HTMLElement) => {
      const root = list.current
      const box = card.querySelector(picture)?.getBoundingClientRect()

      if (root && box) setOver({ key, style: placed(root, box, fit === "square") })
    }

    return {
      "data-hover": key,
      "data-live": live && over?.key === key ? "" : undefined,
      onPointerEnter: (event: PointerEvent<HTMLElement>) => place(event.currentTarget),
      onPointerLeave: () => setOver(null),
      onFocus: (event: FocusEvent<HTMLElement>) => place(event.currentTarget),
      onBlur: () => setOver(null),
    }
  }

  // Out of a card, the canvas leaves too: a canvas drawn once keeps its last frame. The class says it as well as the style: a preview that fails cleans the style of its canvas.
  const style: CSSProperties = over ? { ...over.style, visibility: live ? "visible" : "hidden" } : { visibility: "hidden" }

  return {
    canvas,
    style,
    watch,
    className: over ? "list-live" : "list-live list-live--away",
  }
}
