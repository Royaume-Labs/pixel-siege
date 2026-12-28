import { formatNumber } from "@/ui/screens/hud-format"
import type { HudVitals } from "@/ui/screens/hud-types"
import { HealthBar } from "@/ui/components/health-bar"
import { RoyIcon } from "@/ui/components/roy-icon"

export interface VitalsProps {
  name: string
  health: HudVitals["health"]
  guard?: number
  stamina?: HudVitals["stamina"]
  /** ROY, `null` while unknown. */
  credits?: number | null
  /** Second winds left, without any outside a run. */
  winds?: number
}

/** One chevron at most: the second wind a run holds. */
const WINDS = 1

/**
 * The player card at the bottom left, on a plate of dark glass: the head, the
 * name, the health and the shield, the endurance, the second wind and the ROY.
 */
export function Vitals({ name, health, guard = 0, stamina, credits, winds }: VitalsProps) {
  return (
    <section className="vitals" aria-label="Vitalité">
      <img className="vitals__head" src="/assets/ui/hud/soldier.webp" alt="" />
      <div className="vitals__body hud-frame">
        <p className="vitals__name">{name}</p>
        <HealthBar health={health} guard={guard} stamina={stamina} />
        <p className="vitals__meta">
          {winds !== undefined && (
            <span className="vitals__winds" aria-label={`Second souffles : ${formatNumber(winds)}`}>
              {Array.from({ length: Math.max(WINDS, winds) }, (_, index) => (
                <span key={index} className={index < winds ? "vitals__wind" : "vitals__wind is-spent"} />
              ))}
            </span>
          )}
          <span className="vitals__credits hud-figure">
            <RoyIcon />
            {credits == null ? "–" : formatNumber(credits)} <small>ROY</small>
          </span>
        </p>
      </div>
    </section>
  )
}
