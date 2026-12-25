import type { HudUpdate } from '../../shared/types/hud.ts'

const NAMES = {
  vision: 'VISION',
  drone: 'DRONE',
  nuke: 'BOMBE NUCLÉAIRE',
}

export type StreakGaugeProps = NonNullable<HudUpdate['streak']> & {
  keyName: string
}

/** Kills without being hit, and what they have earned. */
export function StreakGauge({
  count,
  next,
  ready,
  visionLeft,
  keyName,
}: StreakGaugeProps) {
  return (
    <div className="streak" aria-label="Série">
      <p className="streak__count">
        SÉRIE {count}
        {next !== null && <small> / {next}</small>}
      </p>
      <div className="streak__bar">
        <span
          style={{
            width: `${Math.min(100, (count / (next ?? count)) * 100 || 0)}%`,
          }}
        />
      </div>
      {ready && (
        <p className="streak__ready">
          <kbd>{keyName}</kbd> {NAMES[ready]}
        </p>
      )}
      {visionLeft > 0 && (
        <p className="streak__vision">VISION {Math.ceil(visionLeft)} s</p>
      )}
    </div>
  )
}
