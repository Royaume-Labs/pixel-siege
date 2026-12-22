import { formatNumber, toPercent } from '../screens/hud-format.js'
import { SvgIcon } from './svg-icon.jsx'

/**
 * Avatar, name, level, XP bar and rank chevrons, at the top left.
 *
 * @param {{
 *   name: string,
 *   level: number,
 *   rank: number,
 *   xp: number,
 *   xpNext: number,
 * }} props
 */
export function PlayerCard({ name, level, rank, xp, xpNext }) {
  const rankLabel = `Rang ${rank}`

  return (
    <section className="player-card">
      <div className="player-card__avatar" aria-hidden="true">
        <SvgIcon name="character" />
      </div>
      <div className="player-card__body">
        <div className="player-card__header">
          <span className="player-card__name">{name}</span>
          <span className="player-card__rank" role="img" aria-label={rankLabel}>
            {Array.from({ length: rank }, (_, index) => (
              <SvgIcon key={index} name="rank" />
            ))}
          </span>
        </div>
        <span className="player-card__level">Niv. {level}</span>
        <div
          className="player-card__xp-bar"
          role="progressbar"
          aria-label="Expérience"
          aria-valuemin={0}
          aria-valuemax={xpNext}
          aria-valuenow={xp}
        >
          <span
            className="player-card__xp-fill"
            style={{ width: `${toPercent(xp, xpNext)}%` }}
          />
        </div>
        <span className="player-card__xp-value">
          {formatNumber(xp)} / {formatNumber(xpNext)} XP
        </span>
      </div>
    </section>
  )
}
