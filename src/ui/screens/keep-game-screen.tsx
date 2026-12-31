/*
 * The runs a player kept before there was one at a time: one is chosen to go
 * on with. Nothing is deleted until the choice is confirmed.
 */
import { useState } from "react"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { Panel } from "@/ui/components/panel"
import type { SaveEntry } from "@/ui/hooks/use-saved-games"
import { formatNumber } from "@/ui/screens/hud-format"

export interface KeepGameScreenProps {
  games: readonly SaveEntry[]
  difficulties: readonly {
    id: string
    label: string
  }[]
  /** The run kept becomes the only one: the others are removed from the server. */
  onKeep: (id: string) => void
  onBack: () => void
}

const date = (savedAt: number) => new Date(savedAt).toLocaleDateString("fr-FR")

/** A run in a line: its wave, its difficulty, its score and when it was left. */
const lineOf = ({ difficulty, wave, score, savedAt }: SaveEntry, difficulties: KeepGameScreenProps["difficulties"]) =>
  `Vague ${wave} · ${difficulties.find(({ id }) => id === difficulty)?.label ?? difficulty}, score ${formatNumber(score)}, le ${date(savedAt)}`

export const KeepGameScreen = ({ games, difficulties, onKeep, onBack }: KeepGameScreenProps) => {
  // The run asked to keep, or none.
  const [chosen, setChosen] = useState<SaveEntry | null>(null)

  return (
    <PageScreen title="CHOISIR LA PARTIE À GARDER" subtitle="Une seule partie à la fois" onBack={chosen ? () => setChosen(null) : onBack}>
      {games.map((game) => (
        <Panel key={game.id} className="ui-tile saved-game">
          <span className="ui-card__title">{lineOf(game, difficulties)}</span>
          <span className="saved-game__actions">
            <Button variant="primary" onClick={() => setChosen(game)}>
              GARDER
            </Button>
          </span>
        </Panel>
      ))}
      <p className="ui-note" role="alert">
        Les autres parties seront supprimées. Cette action est irréversible.
      </p>
      {chosen && (
        <ConfirmDialog
          title="GARDER CETTE PARTIE ?"
          message={`${lineOf(chosen, difficulties)} devient votre seule partie. Les autres seront supprimées. Cette action est irréversible.`}
          confirmLabel="GARDER"
          onConfirm={() => onKeep(chosen.id)}
          onCancel={() => setChosen(null)}
        />
      )}
    </PageScreen>
  )
}
