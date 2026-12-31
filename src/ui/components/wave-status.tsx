import type { HudRun } from "@/ui/screens/hud-types"
import { formatNumber } from "@/ui/screens/hud-format"

export type WaveStatusProps = Pick<HudRun, "wave" | "waveCount" | "score" | "remaining" | "kills" | "ownKills" | "breakSeconds">

/**
 * The wave and what is left of it, at the top right: the number of the wave
 * over the count of the chapter, the score, the zombies left (or the seconds
 * before the next wave), the kills of the player and those of the squad.
 */
export const WaveStatus = ({ wave, waveCount, score, remaining, kills, ownKills, breakSeconds }: WaveStatusProps) => {
  const breakMinutes = Math.floor((breakSeconds ?? 0) / 60)

  return (
    <section className="wave-status" aria-label="Partie en cours">
      <div className="wave-status__wave hud-frame">
        <p className="hud-kicker">Vague</p>
        <p className="wave-status__number">
          {wave}
          <span className="wave-status__total">/ {formatNumber(waveCount)}</span>
        </p>
        <p className="wave-status__score">
          Score <b className="hud-figure">{formatNumber(score)}</b>
        </p>
      </div>
      <div className="wave-status__zombies hud-frame">
        {breakSeconds === null ? (
          <p className="wave-status__line">
            <svg className="wave-status__skull" viewBox="0 0 8 8" aria-hidden="true">
              <path d="M1 0h6v1h1v4H6v1h1v2H5V7H3v1H1V6h1V5H0V1h1zM1 2v2h2V2zM5 2v2h2V2z" />
            </svg>
            Restants <b className="hud-figure">{formatNumber(remaining)}</b>
          </p>
        ) : (
          <p className="wave-status__line wave-status__line--break">
            Prochaine vague
            <b className="hud-figure">
              {breakMinutes}:{String((breakSeconds ?? 0) % 60).padStart(2, "0")}
            </b>
          </p>
        )}
        <p className="wave-status__line">
          Éliminations <b className="hud-figure">{formatNumber(ownKills)}</b>
        </p>
        {ownKills !== kills && (
          <p className="wave-status__line">
            Escouade <b className="hud-figure">{formatNumber(kills)}</b>
          </p>
        )}
      </div>
    </section>
  )
}
