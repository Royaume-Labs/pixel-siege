import { cn } from "@/lib/cn"
import { HudFrame } from "@/components/game/hud/frame"

export interface HudCompassProps {
  /** Where the player looks, in degrees, north at zero. */
  heading: number
  className?: string
}

/** Half of what the strip shows on each side of the centre. */
const RANGE = 60
const STEP = 15
const SAID: Readonly<Record<number, string>> = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO" }

/** The compass, top centre: the quarters around the way the player looks, north up, the heading under the pointer. */
export const HudCompass = ({ heading, className }: HudCompassProps) => {
  const at = ((Math.round(heading) % 360) + 360) % 360
  const ticks = Array.from({ length: (2 * RANGE) / STEP + 1 }, (_, index) => {
    const angle = (Math.floor((at - RANGE) / STEP) * STEP + index * STEP + 360) % 360
    const offset = ((angle - at + 540) % 360) - 180
    return { angle, offset, label: SAID[angle] }
  })
  return (
    <HudFrame
      className={cn("relative flex h-36 w-[calc(480*var(--ui-unit))] flex-col items-center justify-end overflow-hidden pb-6", className)}
      role="img"
      aria-label={`Cap ${at} degrés`}
    >
      <span aria-hidden className="absolute top-0 h-[calc(100%-24*var(--ui-unit))] w-2 bg-siege" />
      {ticks.map(({ angle, offset, label }) => (
        <span key={angle} className="absolute top-0 flex h-full flex-col items-center" style={{ left: `${50 + (offset / RANGE) * 50}%` }}>
          <span className={cn("w-2 bg-steel", label ? "h-12" : "h-6 opacity-60")} />
          {label ? <span className="mt-4 font-display text-xs leading-none text-text-dim uppercase">{label}</span> : null}
        </span>
      ))}
      <span className="font-mono text-2xs leading-none text-text-faint tabular-nums">{at}°</span>
    </HudFrame>
  )
}
