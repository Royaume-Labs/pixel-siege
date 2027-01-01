import { cn } from "@/lib/cn"

export interface HudCrosshairProps {
  /** How far the arms stand from the centre, in units: the weapon's spread. */
  spread: number
  /** A shot just landed: four marks on the diagonals. */
  hit?: boolean
  colour: string
  className?: string
}

const ARM = "absolute size-[calc(6*var(--ui-unit))]"

/** The crosshair, centre of the scene: four squares at the spread of the weapon, a point within; the marks of a shot that lands. */
export const HudCrosshair = ({ spread, hit = false, colour, className }: HudCrosshairProps) => {
  const reach = `calc(${spread} * var(--ui-unit))`
  return (
    <div className={cn("pointer-events-none relative size-0", className)} style={{ color: colour }} aria-hidden>
      <span className={cn(ARM, "bg-current")} style={{ left: `calc(-1 * ${reach} - 3 * var(--ui-unit))`, top: "calc(-3 * var(--ui-unit))" }} />
      <span className={cn(ARM, "bg-current")} style={{ left: reach, top: "calc(-3 * var(--ui-unit))" }} />
      <span className={cn(ARM, "bg-current")} style={{ left: "calc(-3 * var(--ui-unit))", top: `calc(-1 * ${reach} - 3 * var(--ui-unit))` }} />
      <span className={cn(ARM, "bg-current")} style={{ left: "calc(-3 * var(--ui-unit))", top: reach }} />
      <span className="absolute left-0 size-[calc(2*var(--ui-unit))] bg-current" style={{ top: "calc(-1 * var(--ui-unit))" }} />
      {hit
        ? ["-1,-1", "1,-1", "-1,1", "1,1"].map((sign) => {
            const [x, y] = sign.split(",").map(Number)
            return (
              <span
                key={sign}
                className="absolute size-[calc(8*var(--ui-unit))] rotate-45 animate-fade-out bg-text"
                style={{ left: `calc(${x} * (${reach} + 6 * var(--ui-unit)))`, top: `calc(${y} * (${reach} + 6 * var(--ui-unit)))` }}
              />
            )
          })
        : null}
    </div>
  )
}
