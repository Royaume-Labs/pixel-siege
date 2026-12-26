import { useState, type FormEvent } from 'react'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { Panel } from '../components/panel.tsx'
import { Screen } from '../components/screen.tsx'
import { TextField } from '../components/text-field.tsx'
import { useEscape } from '../hooks/use-escape.ts'

export interface MultiplayerScreenProps {
  onHost?: () => void
  onJoin?: (code: string) => void
  /** Code of the game played last, offered to come back to it. */
  previousCode?: string
  onBack: () => void
}

/**
 * Host a game or join one by code. Each action stays disabled until its
 * callback is supplied: the session layer does not exist yet.
 */
export function MultiplayerScreen({
  onHost,
  onJoin,
  previousCode = '',
  onBack,
}: MultiplayerScreenProps) {
  const [code, setCode] = useState(previousCode)
  const trimmed = code.trim().toUpperCase()

  useEscape(onBack)

  function handleJoin(event: FormEvent) {
    event.preventDefault()
    if (trimmed) onJoin?.(trimmed)
  }

  return (
    <Screen
      label="Multijoueur"
      className="menu-screen"
      hints={[{ keys: 'Échap', label: 'Retour' }]}
    >
      <div className="menu-screen__column">
        <Heading title="MULTIJOUEUR" subtitle="Opération en escouade" />
        <Button variant="primary" disabled={!onHost} onClick={onHost}>
          HÉBERGER UNE PARTIE
        </Button>
        <form className="menu-screen__join" onSubmit={handleJoin}>
          <TextField
            label="Code de la partie"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <Button type="submit" disabled={!onJoin || !trimmed}>
            REJOINDRE
          </Button>
        </form>
        <Button className="ui-back" autoFocus onClick={onBack}>
          RETOUR
        </Button>
      </div>
      {!onHost && !onJoin && (
        <Panel className="menu-screen__brief">
          <h2 className="menu-screen__brief-title">Bientôt</h2>
          <p>Le jeu en ligne est en préparation. Le solo est disponible.</p>
        </Panel>
      )}
    </Screen>
  )
}
