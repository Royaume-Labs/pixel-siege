import type { HudBoss } from '../screens/hud-types.ts'
import { formatNumber, toPercent } from '../screens/hud-format.ts'

/**
 * Health of the mega boss, under the compass. Each boss has its own look
 * (`boss-bar--<kind>`); the notches mark the stages.
 */
export function BossBar({
  kind,
  name,
  health,
  maxHealth,
  stage,
  stages,
  guarded,
}: HudBoss) {
  return (
    <section
      className={`boss-bar boss-bar--${kind}${guarded ? ' boss-bar--guarded' : ''}`}
      aria-label={`Boss : ${name}`}
    >
      <h2 className="boss-bar__name ui-title">{name}</h2>
      <div
        className="boss-bar__track"
        role="meter"
        aria-label="Vie du boss"
        aria-valuemin={0}
        aria-valuemax={maxHealth}
        aria-valuenow={health}
      >
        <div
          className="boss-bar__fill"
          style={{ width: `${toPercent(health, maxHealth)}%` }}
        />
        {Array.from({ length: stages - 1 }, (_, index) => (
          <span
            key={index}
            className="boss-bar__notch"
            style={{ left: `${((index + 1) * 100) / stages}%` }}
          />
        ))}
      </div>
      <p className="boss-bar__detail">
        PALIER {stage} / {stages} · {formatNumber(health)} PV
        {guarded && ' · INVULNÉRABLE'}
      </p>
    </section>
  )
}
