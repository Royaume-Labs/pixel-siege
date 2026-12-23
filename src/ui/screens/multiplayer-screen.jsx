import { useState } from 'react'
import { Button } from '../components/button.jsx'
import { Heading } from '../components/heading.jsx'
import { Panel } from '../components/panel.jsx'
import { Screen } from '../components/screen.jsx'
import { TextField } from '../components/text-field.jsx'
import { useEscape } from '../hooks/use-escape.js'

/**
 * Host a game or join one by code. Each action stays disabled until its
 * callback is supplied: the session layer does not exist yet.
 *
 * @param {{
 *   onHost?: () => void,
 *   onJoin?: (code: string) => void,
 *   onBack: () => void,
 * }} props
 */
export function MultiplayerScreen({ onHost, onJoin, onBack }) {
  const [code, setCode] = useState('')
  const trimmed = code.trim().toUpperCase()

  useEscape(onBack)

  function handleJoin(event) {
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
          <Button type="submit" size="small" disabled={!onJoin || !trimmed}>
            REJOINDRE
          </Button>
        </form>
        <Button autoFocus onClick={onBack}>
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
