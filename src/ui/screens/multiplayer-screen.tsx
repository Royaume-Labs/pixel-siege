import { useState, type FormEvent } from 'react'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { Panel } from '../components/panel.tsx'
import { Screen } from '../components/screen.tsx'
import { TextField } from '../components/text-field.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { usePublicRooms } from '../hooks/use-public-rooms.ts'

export interface MultiplayerScreenProps {
  /** Host a game anybody can join, or one joined by its code only. */
  onHost?: (open: boolean) => void
  onJoin?: (code: string) => void
  /** Code of the game played last, offered to come back to it. */
  previousCode?: string
  onBack: () => void
}

const formatNumber = new Intl.NumberFormat('fr-FR').format

/**
 * The games of the server, as Minecraft lists its worlds: the public ones,
 * joined with a click; and a game of one's own, public or private. A private
 * game is joined by its code alone, which the host gives to whom they want.
 */
export function MultiplayerScreen({ onHost, onJoin, previousCode = '', onBack }: MultiplayerScreenProps) {
  const [code, setCode] = useState(previousCode)
  const [open, setOpen] = useState(false)
  const trimmed = code.trim().toUpperCase()
  const { rooms, failed } = usePublicRooms()

  useEscape(onBack)

  function handleJoin(event: FormEvent) {
    event.preventDefault()
    if (trimmed) onJoin?.(trimmed)
  }

  return (
    <Screen label="Multijoueur" className="menu-screen" hints={[{ keys: 'Échap', label: 'Retour' }]}>
      <div className="menu-screen__column">
        <Heading title="MULTIJOUEUR" subtitle="Opération en escouade" />

        <h2 className="ui-section">Parties publiques</h2>
        {rooms.length === 0 ? (
          <Panel className="menu-screen__brief">
            <p>{failed ? 'Impossible de lire la liste des parties.' : 'Aucune partie publique pour le moment. Hébergez la vôtre.'}</p>
          </Panel>
        ) : (
          <ul className="rooms" aria-label="Parties publiques">
            {rooms.map((room) => (
              <li key={room.code} className="rooms__room">
                <span className="rooms__code">{room.code}</span>
                <span className="rooms__detail">
                  {formatNumber(room.players)} joueur{room.players > 1 ? 's' : ''}
                  {room.underway ? ` · vague ${formatNumber(room.wave)}` : ' · en attente'}
                </span>
                <Button variant="primary" disabled={!onJoin} onClick={() => onJoin?.(room.code)}>
                  REJOINDRE
                </Button>
              </li>
            ))}
          </ul>
        )}

        <h2 className="ui-section">Rejoindre par code</h2>
        <form className="menu-screen__join" onSubmit={handleJoin}>
          <TextField label="Code de la partie" value={code} onChange={(event) => setCode(event.target.value)} />
          <Button type="submit" disabled={!onJoin || !trimmed}>
            {trimmed && trimmed === previousCode ? 'REPRENDRE' : 'REJOINDRE'}
          </Button>
        </form>

        <h2 className="ui-section">Héberger une partie</h2>
        <div className="rooms__privacy" role="group" aria-label="Visibilité de la partie">
          <Button aria-pressed={!open} onClick={() => setOpen(false)}>
            PRIVÉE
          </Button>
          <Button aria-pressed={open} onClick={() => setOpen(true)}>
            PUBLIQUE
          </Button>
        </div>
        <p className="ui-note">{open ? 'Tout le monde la voit dans la liste et peut la rejoindre.' : 'Seuls ceux à qui vous donnez le code la rejoignent.'}</p>
        <Button variant="primary" disabled={!onHost} onClick={() => onHost?.(open)}>
          HÉBERGER
        </Button>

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
