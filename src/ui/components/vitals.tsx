import { formatNumber } from '@/ui/screens/hud-format'
import type { HudVitals } from '@/ui/screens/hud-types'
import { HealthBar } from '@/ui/components/health-bar'
import { RoyIcon } from '@/ui/components/roy-icon'

export interface VitalsProps {
  name: string
  health: HudVitals['health']
  guard?: number
  /** ROY, `null` while unknown. */
  credits?: number | null
  /** Second winds left, without any outside a run. */
  winds?: number
}

/** Three chevrons at most: the second winds of a run. */
const WINDS = 3

/**
 * The player card at the bottom left: the head, the name, the health and the
 * shield, the second winds and the ROY.
 */
export function Vitals({ name, health, guard = 0, credits, winds }: VitalsProps) {
  return (
    <section className="vitals" aria-label="Vitalité">
      <img className="vitals__head" src="/assets/ui/hud/soldier.webp" alt="" />
      <div className="vitals__body">
        <p className="vitals__name">{name}</p>
        <HealthBar health={health} guard={guard} />
        <p className="vitals__meta">
          {winds !== undefined && (
            <span className="vitals__winds" aria-label={`Second souffles : ${formatNumber(winds)}`}>
              {Array.from({ length: Math.max(WINDS, winds) }, (_, index) => (
                <span key={index} className={index < winds ? 'vitals__wind' : 'vitals__wind is-spent'} />
              ))}
            </span>
          )}
          <span className="vitals__credits hud-figure">
            <RoyIcon />
            {credits == null ? '–' : formatNumber(credits)} <small>ROY</small>
          </span>
        </p>
      </div>
    </section>
  )
}
