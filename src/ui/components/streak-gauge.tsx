import type { HudUpdate } from '../../shared/types/hud.ts'
import { HudFrame } from './hud-frame.tsx'

const CELLS = 10
const SLOT_SHAPE = '42,0 257,0 257,228 32,228 17,210 0,205 0,50 27,22'
const GAUGE_SHAPE = '10,0 44,0 54,10 54,138 44,148 10,148 0,138 0,10'

const NAMES = {
  vision: 'VISION',
  drone: 'DRONE',
  nuke: 'BOMBE',
}

export type StreakGaugeProps = NonNullable<HudUpdate['streak']> & {
  keyName: string
}

/**
 * Kills without being hit, as a vertical gauge without text, and above it the
 * slot of what they have earned.
 */
export function StreakGauge({
  count,
  next,
  ready,
  visionLeft,
  keyName,
}: StreakGaugeProps) {
  const lit = Math.floor(Math.min(1, count / (next ?? count) || 0) * CELLS)
  return (
    <div className="streak">
      {(ready || visionLeft > 0) && (
        <HudFrame className="streak__slot" shape={SLOT_SHAPE} size={[257, 228]}>
          <kbd className="streak__key">{keyName}</kbd>
          <p className={ready ? 'streak__ready' : 'streak__vision'}>
            {ready ? NAMES[ready] : `${Math.ceil(visionLeft)} s`}
          </p>
        </HudFrame>
      )}
      <HudFrame
        className="streak__gauge"
        shape={GAUGE_SHAPE}
        size={[54, 148]}
        role="meter"
        aria-label="Série"
        aria-valuemin={0}
        aria-valuemax={next ?? count}
        aria-valuenow={count}
      >
        {Array.from({ length: CELLS }, (_, index) => (
          <span
            key={index}
            className={
              index < lit ? 'streak__cell streak__cell--lit' : 'streak__cell'
            }
          />
        ))}
      </HudFrame>
      <kbd className="streak__key">{keyName}</kbd>
    </div>
  )
}
