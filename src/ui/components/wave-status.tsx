import { formatNumber } from '../screens/hud-format.ts'
import { Panel } from './panel.tsx'

/**
 * Wave counter with one pip per wave, score, kills, difficulty and seed, at
 * the top left.
 *
 * @param {{
 *   wave: number,
 *   waveCount: number,
 *   score: number,
 *   kills: number,
 *   difficulty: string,
 *   seed: string,
 * }} props
 */
export function WaveStatus({
  wave,
  waveCount,
  score,
  kills,
  difficulty,
  seed,
}: {
    wave: number
    waveCount: number
    score: number
    kills: number
    difficulty: string
    seed: string
  }) {
  return (
    <Panel as="section" className="wave-status" aria-label="Partie en cours">
      <h2 className="wave-status__title ui-title">
        VAGUE {wave}
        <span className="wave-status__total"> / {waveCount}</span>
      </h2>
      <ol className="wave-status__pips" aria-hidden="true">
        {Array.from({ length: waveCount }, (_, index) => {
          const number = index + 1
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
