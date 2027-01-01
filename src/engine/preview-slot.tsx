import { useEffect, useRef, useState, type ReactNode } from "react"
import { useEngine, type PreviewHandle, type PreviewKind, type Turntable } from "@/engine/port"
import { cn } from "@/lib/cn"

export interface PreviewSlotProps<K extends PreviewKind> {
  kind: K
  subject: unknown
  /** The part of the model the stage is on, `null` for the whole of it. */
  focus?: string | null
  /** How the model turns: by the pointer only, always, or while the pointer is over the slot. */
  turntable?: Turntable
  /** Lowers the model in its frame by this share of the height framed: the top of the stage stays free for a title. */
  lower?: number
  /** The pointer may turn the model by dragging it; off where the model only turns on the turntable. */
  drag?: boolean
  label: string
  fallback: ReactNode
  className?: string
}

/** Where the game draws a model. Until the port brings a renderer, or when it fails, the slot shows what the interface gives in its place. */
export const PreviewSlot = <K extends PreviewKind>({
  kind,
  subject,
  focus = null,
  turntable = "still",
  lower = 0,
  drag = true,
  label,
  fallback,
  className,
}: PreviewSlotProps<K>) => {
  const { previews } = useEngine()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const handle = useRef<PreviewHandle | null>(null)
  const focusRef = useRef(focus)
  focusRef.current = focus
  const turntableRef = useRef(turntable)
  turntableRef.current = turntable
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!previews || !canvas) return
    const ask = new AbortController()
    let alive = true
    setFailed(false)
    Promise.resolve(previews.mount(kind, canvas, subject, ask.signal)).then(
      (mounted) => {
        if (alive) {
          handle.current = mounted
          mounted.focus?.(focusRef.current)
          mounted.turntable?.(turntableRef.current)
        } else mounted.dispose()
      },
      (error) => {
        // A slot that stopped waiting is the StrictMode double mount stepping aside, not a failure.
        if (!alive || ask.signal.aborted) return
        console.error(`The ${kind} preview failed`, error)
        setFailed(true)
      },
    )
    return () => {
      alive = false
      ask.abort()
      handle.current?.dispose()
      handle.current = null
    }
  }, [previews, kind])

  useEffect(() => {
    handle.current?.update?.(subject)
  }, [subject])

  useEffect(() => {
    handle.current?.focus?.(focus)
  }, [focus])

  useEffect(() => {
    handle.current?.turntable?.(turntable)
  }, [turntable])

  useEffect(() => {
    handle.current?.lower?.(lower)
  }, [lower])

  const live = Boolean(previews) && !failed
  return (
    <div
      className={cn("relative", className)}
      onPointerEnter={turntable === "hover" ? () => handle.current?.hover?.(true) : undefined}
      onPointerLeave={turntable === "hover" ? () => handle.current?.hover?.(false) : undefined}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className={cn("absolute inset-0 size-full touch-none", !drag && "pointer-events-none", !live && "hidden")}
      />
      {live ? null : fallback}
    </div>
  )
}
