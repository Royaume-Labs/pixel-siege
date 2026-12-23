import { PageScreen } from '../components/page-screen.tsx'
import { formatNumber } from './hud-format.ts'

/**
 * Best score of each difficulty.
 *
 * @param {{
 *   difficulties: { id: string, label: string }[],
 *   bestScores: { difficulty: string, score: number }[],
 *   onBack: () => void,
 * }} props
 */
export function RecordsScreen({ difficulties, bestScores, onBack }: {
    difficulties: { id: string; label: string }[]
    bestScores: { difficulty: string; score: number }[]
    onBack: () => void
  }) {
  return (
    <PageScreen title="RECORDS" subtitle="Vos meilleurs scores" onBack={onBack}>
      <dl className="ui-list">
        {difficulties.map((difficulty) => {
          const best = bestScores.find(
            (entry) => entry.difficulty === difficulty.id,
          )
          return (
            <div key={difficulty.id}>
              <dt>{difficulty.label}</dt>
              <dd>{best ? formatNumber(best.score) : 'Aucun record'}</dd>
            </div>
          )
        })}
      </dl>
    </PageScreen>
  )
}
