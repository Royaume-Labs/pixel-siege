/*
 * What the render asks of the page it draws on. A game without one, headless
 * in Node or in a test, runs the same code: its views draw no texture.
 */

/** Whether a page is there to draw on. */
export const hasPage = () => typeof document !== "undefined"

/** Pixels of the screen for one CSS pixel; 1 without a page. */
export const screenPixelRatio = () => (typeof window === "undefined" ? 1 : window.devicePixelRatio || 1)

/** A canvas to draw a texture on, with its 2D context; `null` without a page, or where the canvas given draws nothing. */
export const drawingCanvas = (width: number, height: number) => {
  if (!hasPage()) return null

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  return context ? { canvas, context } : null
}
