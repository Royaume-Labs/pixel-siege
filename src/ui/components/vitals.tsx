import type { HudVitals } from '@/ui/screens/hud-types'
import { HealthBar } from '@/ui/components/health-bar'
import { HudFrame } from '@/ui/components/hud-frame'
import { RoyIcon } from '@/ui/components/roy-icon'
import { formatNumber } from '@/ui/screens/hud-format'

const SHAPE = '118,0 348,0 373,50 378,56 773,56 798,88 813,143 1168,143 1168,258 1518,268 1518,378 1496,406 1128,406 1108,436 33,436 0,403 0,108 38,66 68,33'

export interface VitalsProps {
  name: string
  health: HudVitals['health']
  guard?: number
  /** ROY, `null` while unknown. */
  credits?: number | null
  /** Second winds left, without any outside a run. */
  winds?: number
}

/**
 * The player card at the bottom left: head, name, ROY, second winds,
 * health and shield.
 */
export function Vitals({ name, health, guard = 0, credits, winds }: VitalsProps) {
  return (
    <HudFrame as="section" className="vitals" shape={SHAPE} size={[1518, 436]} aria-label="Vitalité">
      <img className="vitals__head" src="/assets/ui/hud/soldier.webp" alt="" />
      <p className="vitals__name">{name}</p>
      <p className="vitals__credits">
        <RoyIcon />
        {credits == null ? '–' : formatNumber(credits)} <small>ROY</small>
      </p>
      {winds !== undefined && (
        <p className="vitals__winds" aria-label={`Seconds souffles : ${winds}`}>
          {Array.from({ length: Math.max(3, winds) }, (_, index) => (
            <span key={index} className={index < winds ? 'vitals__wind' : 'vitals__wind is-spent'} />
          ))}
        </p>
      )}
      <HealthBar health={health} guard={guard} />
    </HudFrame>
  )
}
