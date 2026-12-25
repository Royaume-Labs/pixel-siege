import type { HudUpdate } from '../../shared/types/hud.ts'

export type LifeStatusProps = HudUpdate['life']

/**
 * Second winds left, and what happens to a player who fell: getting back up,
 * or out until the next wave.
 */
export function LifeStatus({
  winds,
  reviveIn,
  out,
  watching,
}: LifeStatusProps) {
  return (
    <>
      <p className="life-winds" aria-label={`Seconds souffles : ${winds}`}>
        SECONDS SOUFFLES
        {Array.from({ length: Math.max(3, winds) }, (_, index) => (
          <span
            key={index}
            className={
              index < winds ? 'life-winds__pip' : 'life-winds__pip is-spent'
            }
          />
        ))}
      </p>
      {reviveIn !== null && (
        <p className="life-banner" role="status">
          SECOND SOUFFLE DANS {Math.ceil(reviveIn)}
        </p>
      )}
      {out && (
        <p className="life-banner life-banner--out" role="status">
          ÉLIMINÉ
          {watching && (
            <small>Retour à la vague suivante · Clic : joueur suivant</small>
          )}
        </p>
      )}
    </>
  )
}
