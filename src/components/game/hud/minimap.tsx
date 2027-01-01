import type { HudBlip, HudMap } from "@/types/hud"
import { projectToMap } from "@/lib/hud-map"
import { clamp } from "@/lib/format"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudMinimapProps {
  /** Where the player looks, in degrees, north at zero: always up on the map. */
  heading: number
  minimap: HudMap
  className?: string
}

const COLOUR: Readonly<Record<HudBlip["kind"], string>> = {
  player: "bg-steel-bright",
  enemy: "bg-siege-bright",
  objective: "bg-roy",
  station: "bg-success",
  boss: "bg-siege",
}
const SIZE: Readonly<Record<HudBlip["kind"], string>> = { player: "size-6", enemy: "size-6", objective: "size-8", station: "size-8", boss: "size-10" }
/** The four winds, and where each stands from the player, in shares of what the map shows. */
const WINDS: readonly (readonly [string, number, number])[] = [
  ["N", 0, -1],
  ["E", 1, 0],
  ["S", 0, 1],
  ["O", -1, 0],
]

/** The mini-carte, as the games of the kingdom draw it: a square map that turns under the player, the winds around, what stands nearby marked. */
export const HudMinimap = ({ heading, minimap, className }: HudMinimapProps) => {
  const at = (x: number, z: number) => projectToMap(x, z, heading, minimap.range)
  return (
    <HudFrame aria-label="Mini-carte" className={cn("relative size-[calc(112*var(--ui-unit))] p-0 px-texture-grid", className)}>
      {WINDS.map(([wind, x, z]) => {
        const where = at(x * minimap.range, z * minimap.range)
        return (
          <span
            key={wind}
            aria-hidden
            className={cn(
              "absolute flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center font-mono text-2xs leading-none",
              wind === "N" ? "text-roy" : "text-text-faint",
            )}
            style={{ left: `${50 + where.x * 42}%`, top: `${50 + where.y * 42}%` }}
          >
            {wind}
          </span>
        )
      })}
      {minimap.blips.map((blip, index) => {
        const where = at(blip.x, blip.z)
        return (
          <span
            key={`${blip.kind}-${index}`}
            className={cn("absolute -translate-x-1/2 -translate-y-1/2", COLOUR[blip.kind], SIZE[blip.kind])}
            style={{ left: `${50 + clamp(where.x, -0.86, 0.86) * 50}%`, top: `${50 + clamp(where.y, -0.86, 0.86) * 50}%` }}
          />
        )
      })}
      <span className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 border-2 border-void bg-text" />
    </HudFrame>
  )
}
