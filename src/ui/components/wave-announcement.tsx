import type { HudAnnouncement } from '../screens/hud-types.ts'

/**
 * Title card of a new wave, in the middle of the screen. The animation runs
 * once per wave: the caller keys the component by the wave number.
 */
export function WaveAnnouncement({
  wave,
  total,
  headline,
  standing,
}: HudAnnouncement & { standing?: string }) {
  const digits = String(wave)
  return (
    <div className="wave-announcement" role="status">
      <span className="wave-announcement__band" aria-hidden="true" />
      <p className="wave-announcement__kicker">Début de la vague</p>
      <p className="wave-announcement__number ui-title">
        {Array.from(digits, (digit, index) => (
          <span
            key={index}
            className="wave-announcement__digit"
            style={{ animationDelay: `${0.35 + index * 0.09}s` }}
          >
            {digit}
          </span>
        ))}
      </p>
      <p className="wave-announcement__total">Sur {total}</p>
      {headline && <p className="wave-announcement__headline">{headline}</p>}
      {standing && <p className="wave-announcement__standing">{standing}</p>}
    </div>
  )
}
