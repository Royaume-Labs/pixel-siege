import type { HudRun } from '../screens/hud-types.ts'
import { formatNumber } from '../screens/hud-format.ts'
import { Panel } from './panel.tsx'

export type WaveStatusProps = HudRun

/**
 * Wave counter with pips for the current ten waves, score, kills, difficulty and seed, at
 * the top left.
 */
export function WaveStatus({
  wave,
  waveCount,
  score,
  kills,
  difficulty,
  seed,
}: WaveStatusProps) {
  // One pip per wave of the current block of ten.
  const first = Math.floor((wave - 1) / 10) * 10 + 1
  const pips = Math.max(0, Math.min(10, waveCount - first + 1))
  return (
    <Panel as="section" className="wave-status" aria-label="Partie en cours">
      <h2 className="wave-status__title ui-title">
        VAGUE {wave}
        <span className="wave-status__total"> / {waveCount}</span>
      </h2>
      <ol className="wave-status__pips" aria-hidden="true">
        {Array.from({ length: pips }, (_, index) => {
          const number = first + index
          const state =
            number < wave ? 'done' : number === wave ? 'current' : 'next'
          return (
            <li
              key={number}
              className={`wave-status__pip wave-status__pip--${state}`}
            />
          )
        })}
      </ol>
      <p className="wave-status__score">
        SCORE {formatNumber(score)} · KILLS {formatNumber(kills)}
      </p>
      <p className="wave-status__tags">
        <span className="wave-status__tag">{difficulty}</span>
        <span className="wave-status__tag">SEED {seed}</span>
      </p>
    </Panel>
  )
}
