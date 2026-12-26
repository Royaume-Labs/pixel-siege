import type { HudRun } from '../screens/hud-types.ts'
import { formatNumber } from '../screens/hud-format.ts'
import { HudFrame } from './hud-frame.tsx'

const WAVE_SHAPE =
  '88,0 1163,0 1163,32 1216,32 1208,127 1190,127 1190,152 1206,152 1198,232 1163,232 1163,265 0,265 10,205 38,205 43,167 63,162 68,127 88,117'
const ZOMBIES_SHAPE =
  '6,0 1200,0 1208,28 1228,28 1228,303 1210,323 1193,338 483,338 448,303 418,173 0,173 -12,150 -12,28'

export type WaveStatusProps = Pick<
  HudRun,
  'wave' | 'remaining' | 'kills' | 'breakSeconds'
>

/** The wave number, the zombies left and those killed, at the top right. */
export function WaveStatus({
  wave,
  remaining,
  kills,
  breakSeconds,
}: WaveStatusProps) {
  return (
    <section className="wave-status" aria-label="Partie en cours">
      <HudFrame
        className="wave-status__wave"
        shape={WAVE_SHAPE}
        size={[1216, 265]}
      >
        <h2 className="wave-status__title">
          MANCHE <span className="wave-status__number">{wave}</span>
        </h2>
      </HudFrame>
      <HudFrame
        className="wave-status__zombies"
        shape={ZOMBIES_SHAPE}
        size={[1228, 338]}
      >
        <p className="wave-status__left">
          <svg
            className="wave-status__skull"
            viewBox="0 0 8 8"
            aria-hidden="true"
          >
            <path d="M1 0h6v1h1v4H6v1h1v2H5V7H3v1H1V6h1V5H0V1h1zM1 2v2h2V2zM5 2v2h2V2z" />
          </svg>
          {breakSeconds === null ? (
            <>
              ZOMBIES RESTANTS : <strong>{formatNumber(remaining)}</strong>
            </>
          ) : (
            <>
              PROCHAINE VAGUE DANS{'\u00a0'}
              <strong>
                {Math.floor(breakSeconds / 60)}:
                {String(breakSeconds % 60).padStart(2, '0')}
              </strong>
            </>
          )}
        </p>
        <p className="wave-status__killed">
          ZOMBIES TUÉS : <strong>{formatNumber(kills)}</strong>
        </p>
      </HudFrame>
    </section>
  )
}
