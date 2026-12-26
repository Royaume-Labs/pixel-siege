import type { HudUpdate } from '../../shared/types/hud.ts'

export type LifeStatusProps = Omit<HudUpdate['life'], 'winds'>

/**
 * What happens to a player who fell: getting back up, or out until the next
 * wave.
 */
export function LifeStatus({ reviveIn, out, watching }: LifeStatusProps) {
  return (
    <>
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
