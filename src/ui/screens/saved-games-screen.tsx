import { Button } from '../components/button.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'
import type { SaveEntry } from '../hooks/use-saved-games.ts'
import { formatNumber } from './hud-format.ts'

export interface SavedGamesScreenProps {
  games: readonly SaveEntry[]
  difficulties: readonly { id: string; label: string }[]
  onResume: (id: string) => void
  onDelete: (id: string) => void
  onBack: () => void
}

/** Private games kept on the server, to take up where they were left. */
export function SavedGamesScreen({
  games,
  difficulties,
  onResume,
  onDelete,
  onBack,
}: SavedGamesScreenProps) {
  return (
    <PageScreen
      title="MES PARTIES"
      subtitle="Reprenez à la vague où vous vous êtes arrêté"
      onBack={onBack}
    >
      {games.length === 0 && <p>Aucune partie en cours.</p>}
      {games.map(({ id, difficulty, wave, score, savedAt }) => (
        <Panel key={id} className="ui-tile saved-game">
          <span className="ui-card__title">
            Vague {wave} ·{' '}
            {difficulties.find((entry) => entry.id === difficulty)?.label ??
              difficulty}
          </span>
          <span className="ui-card__description">
            Score {formatNumber(score)}, le{' '}
            {new Date(savedAt).toLocaleDateString('fr-FR')}
          </span>
          <span className="saved-game__actions">
            <Button variant="primary" onClick={() => onResume(id)}>
              REPRENDRE
            </Button>
            <Button onClick={() => onDelete(id)}>SUPPRIMER</Button>
          </span>
        </Panel>
      ))}
    </PageScreen>
  )
}
