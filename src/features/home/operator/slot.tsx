import { BOOSTS } from "@/data/boosts"
import { formatDuration } from "@/lib/format"
import type { BoostRunning, BoostStock } from "@/types/profile"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { Kicker } from "@/components/ui/kicker"
import { cn } from "@/lib/cn"

export interface OperatorSlotProps {
  icon: IconName
  kicker: string
  value: string
  detail: string
  onClick?: () => void
  active?: boolean
}

/** Where the bolts of an active boost rise from: a share of the width, a size, a pace, a start. */
const BOLTS: readonly {
  left: number
  size: number
  duration: number
  delay: number
}[] = [
  { left: 10, size: 10, duration: 4.4, delay: -0.6 },
  { left: 26, size: 14, duration: 3.6, delay: -2.1 },
  { left: 41, size: 10, duration: 5, delay: -3.4 },
  { left: 57, size: 16, duration: 3.8, delay: -1.3 },
  { left: 72, size: 10, duration: 4.6, delay: -2.9 },
  { left: 87, size: 12, duration: 4.1, delay: -0.2 },
]

/** A slot of the operator strip: what it is, what it holds. An active slot boils with bolts, as an aquarium with bubbles. */
export const OperatorSlot = ({ icon, kicker, value, detail, onClick, active = false }: OperatorSlotProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    className={cn(
      "group px-block flex min-w-0 flex-col gap-8 p-16 text-left transition-colors px-texture-dither [--px-shadow:var(--px-lift)] px-notch disabled:cursor-default",
      active
        ? "[--px-fill:var(--color-roy-soft)] [--px-line:var(--color-roy)]"
        : "[--px-fill:var(--color-plate)] [--px-line:var(--color-line-strong)] hover:[--px-line:var(--color-siege)]",
    )}
  >
    {active ? (
      <span aria-hidden className="absolute inset-0 overflow-hidden [clip-path:var(--px-clip)]">
        {BOLTS.map((bolt) => (
          <span
            key={bolt.left}
            className="absolute bottom-0 animate-bubble text-roy motion-reduce:hidden"
            style={{
              left: `${bolt.left}%`,
              width: `calc(${bolt.size} * var(--ui-unit))`,
              animationDuration: `${bolt.duration}s`,
              animationDelay: `${bolt.delay}s`,
            }}
          >
            <PixelIcon name="bolt" className="size-full" />
          </span>
        ))}
      </span>
    ) : null}
    <span className="relative flex items-center justify-between gap-8">
      <Kicker className={active ? "text-roy" : undefined}>{kicker}</Kicker>
      <PixelIcon name={icon} className={active ? "text-roy" : "text-text-faint group-hover:text-siege-bright"} />
    </span>
    <span className="relative truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{value}</span>
    <span className="relative truncate font-mono text-xs text-text-dim">{detail}</span>
  </button>
)

interface BoostSlotProps {
  running: BoostRunning | null
  stock: readonly BoostStock[]
  now: number
  onClick?: () => void
}

/** The boost slot: the one running with its time left and its bolts, else what waits in reserve. */
export const BoostSlot = ({ running, stock, now, onClick }: BoostSlotProps) => {
  const reserve = stock.reduce((sum, item) => sum + item.count, 0)
  return running ? (
    <OperatorSlot
      icon="bolt"
      kicker="Boost"
      value={`×${BOOSTS[running.id].multiplier} XP`}
      detail={formatDuration((running.endsAt - now) / 1000)}
      active
      onClick={onClick}
    />
  ) : (
    <OperatorSlot icon="bolt" kicker="Boost" value={reserve > 0 ? `${reserve} en réserve` : "Aucun"} detail="Double l'XP des vagues" onClick={onClick} />
  )
}
