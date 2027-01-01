import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { Kicker } from "@/components/ui/kicker"
import { toneStyle, type ColourTone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface ToastOptions {
  title: ReactNode
  kicker?: ReactNode
  detail?: ReactNode
  tone?: ColourTone
  icon?: IconName
  duration?: number
}

interface ToastItem extends Omit<ToastOptions, "tone"> {
  id: number
  leaving: boolean
  tone: ColourTone
}

interface ToastApi {
  toast: (options: ToastOptions) => void
}

const ToastContext = createContext<ToastApi | null>(null)
const LEAVE_MS = 220
const DEFAULT_DURATION = 3800

export const useToast = () => {
  const api = useContext(ToastContext)
  if (!api) throw new Error("useToast needs a ToastProvider")
  return api
}

/** What the interface says of an action, a moment after it: a purchase, an unlock, a refusal. */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<ToastItem[]>([])
  const next = useRef(0)
  const timers = useRef<number[]>([])

  const later = useCallback((run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms))
  }, [])

  const dismiss = useCallback(
    (id: number) => {
      setItems((all) => all.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
      later(() => setItems((all) => all.filter((item) => item.id !== id)), LEAVE_MS)
    },
    [later],
  )

  const toast = useCallback(
    (options: ToastOptions) => {
      next.current += 1
      const id = next.current
      setItems((all) => [...all.slice(-3), { ...options, id, leaving: false, tone: options.tone ?? "steel" }])
      later(() => dismiss(id), options.duration ?? DEFAULT_DURATION)
    },
    [dismiss, later],
  )

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((id) => window.clearTimeout(id))
      pending.length = 0
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-[calc(var(--bar-height)+16*var(--ui-unit))] right-24 z-[var(--z-toast)] flex w-440 flex-col gap-8"
      >
        {items.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={() => dismiss(item.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

interface ToastCardProps {
  item: ToastItem
  onDismiss: () => void
}

const ToastCard = ({ item, onDismiss }: ToastCardProps) => (
  <div
    role="status"
    className={cn(
      "px-block pointer-events-auto grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-16 p-20 px-texture-dither [--px-fill:var(--color-plate-strong)] [--px-line:var(--tone)] [--px-shadow:var(--px-lift)] px-notch",
      item.leaving ? "animate-fade-out" : "animate-slide-up-in",
    )}
    style={toneStyle(item.tone)}
  >
    {item.icon ? (
      <span className="text-(--tone)">
        <PixelIcon name={item.icon} className="size-[calc(24*var(--ui-unit))]" />
      </span>
    ) : (
      <span />
    )}
    <div className="flex min-w-0 flex-col gap-6">
      {item.kicker ? <Kicker mark={false}>{item.kicker}</Kicker> : null}
      <span className="font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{item.title}</span>
      {item.detail ? <span className="text-sm text-text-dim">{item.detail}</span> : null}
    </div>
    <button type="button" onClick={onDismiss} aria-label="Fermer la notification" className="-mr-8 justify-self-end p-8 text-text-faint hover:text-text">
      <PixelIcon name="close" />
    </button>
  </div>
)
