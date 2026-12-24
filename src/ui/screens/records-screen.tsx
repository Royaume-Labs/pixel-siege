import { PageScreen } from '../components/page-screen.tsx'
import { formatNumber } from './hud-format.ts'

export interface BestScore {
  difficulty: string
  score: number
}

export interface RecordsScreenProps {
  difficulties: { id: string; label: string }[]
  bestScores: BestScore[]
  onBack: () => void
}

/**
 * Best score of each difficulty.
 */
export function RecordsScreen({
  difficulties,
  bestScores,
  onBack,
}: RecordsScreenProps) {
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
