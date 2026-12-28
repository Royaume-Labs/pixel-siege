import { useEffect, useEffectEvent, useState, type RefObject } from "react"

/**
 * A picture the game draws live on a canvas of the page, for as long as the
 * canvas is shown: the preview it is drawn with is given back, to be led.
 */
export function useLivePreview<T extends { dispose(): void }>(
  create: ((canvas: HTMLCanvasElement) => Promise<T>) | undefined,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  start: (preview: T) => unknown,
) {
  const [preview, setPreview] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const begin = useEffectEvent(start)

  useEffect(() => {
    if (!create) return undefined

    let created: T | null = null
    let left = false

    create(canvasRef.current!)
      .then(async (value) => {
        if (left) return value.dispose()

        created = value
        await begin(value)
        if (!left) setPreview(value)
      })
      .catch((error: unknown) => {
        console.warn("Cannot show the picture", error)
        if (!left) setFailed(true)
      })
    return () => {
      left = true
      created?.dispose()
      setPreview(null)
    }
  }, [create, canvasRef])

  return { preview, failed }
}
