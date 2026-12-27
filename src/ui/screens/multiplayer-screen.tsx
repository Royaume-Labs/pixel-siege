import { useState, type FormEvent } from 'react'
import { Heading } from '@/ui/components/heading'
import { Panel } from '@/ui/components/panel'
import { Button } from '@/ui/components/button'
import { Screen } from '@/ui/components/screen'
import { TextField } from '@/ui/components/text-field'
import { useEscape } from '@/ui/hooks/use-escape'
import { usePublicRooms } from '@/ui/hooks/use-public-rooms'
import { EntryMenu } from '@/ui/screens/entry-menu'

export interface MultiplayerScreenProps {
  /** Host a game anybody can join, or one joined by its code only. */
  onHost?: (open: boolean) => void
  onJoin?: (code: string) => void
  /** Code of the game played last, offered to come back to it. */
  previousCode?: string
  onBack: () => void
}

type Page = 'menu' | 'host' | 'code' | 'public'

const formatNumber = new Intl.NumberFormat('fr-FR').format

/**
 * The games of the server, as Minecraft lays them out: a menu, then one
 * screen for each way in. A private game is joined by its code alone, which
 * the host gives to whom they want; a public one is listed for all.
 */
export function MultiplayerScreen({ onHost, onJoin, previousCode = '', onBack }: MultiplayerScreenProps) {
  const [page, setPage] = useState<Page>('menu')
  const back = () => setPage('menu')

  if (page === 'host') return <HostPage onHost={onHost} onBack={back} />
  if (page === 'code') return <CodePage onJoin={onJoin} previousCode={previousCode} onBack={back} />
  if (page === 'public') return <PublicPage onJoin={onJoin} onBack={back} />

  return (
    <EntryMenu
      label="Multijoueur"
      title="MULTIJOUEUR"
      subtitle="Opération en escouade"
      onBack={onBack}
      entries={[
        {
          label: 'HÉBERGER UNE PARTIE',
          brief: 'Vous ouvrez le salon : privé, rejoint par son code seul, ou public, listé pour tous.',
          onSelect: onHost ? () => setPage('host') : undefined,
        },
        { label: 'REJOINDRE PAR CODE', brief: "Un ami vous a donné le code de sa partie : c'est ici.", onSelect: onJoin ? () => setPage('code') : undefined },
        {
          label: 'PARTIES PUBLIQUES',
          brief: "Les parties ouvertes à tous, rejoignables d'un clic.",
          onSelect: () => setPage('public'),
        },
      ]}
    />
  )
}

/** A game of one's own, private unless said otherwise. */
function HostPage({ onHost, onBack }: Pick<MultiplayerScreenProps, 'onHost' | 'onBack'>) {
  const [open, setOpen] = useState(false)

  useEscape(onBack)

  return (
    <Screen label="Héberger une partie" className="menu-screen" hints={[{ keys: 'Échap', label: 'Retour' }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="HÉBERGER" subtitle="Votre salon, vos règles" />
        <p className="ui-note">Qui peut rejoindre votre partie ?</p>
        <div className="rooms__privacy" role="group" aria-label="Visibilité de la partie">
          <Button aria-pressed={!open} onClick={() => setOpen(false)}>
            PRIVÉE
          </Button>
          <Button aria-pressed={open} onClick={() => setOpen(true)}>
            PUBLIQUE
          </Button>
        </div>
        <p className="ui-note">
          {open
            ? 'Tout le monde la voit dans la liste des parties publiques et peut la rejoindre.'
            : 'Seules les personnes à qui vous donnez le code la rejoignent.'}
        </p>
        <Button variant="primary" disabled={!onHost} onClick={() => onHost?.(open)}>
          HÉBERGER
        </Button>
        <Button className="ui-back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}

/** The code a friend gave. */
function CodePage({ onJoin, previousCode = '', onBack }: Pick<MultiplayerScreenProps, 'onJoin' | 'previousCode' | 'onBack'>) {
  const [code, setCode] = useState(previousCode)
  const trimmed = code.trim().toUpperCase()
  const again = trimmed === previousCode

  useEscape(onBack)

  function handleJoin(event: FormEvent) {
    event.preventDefault()
    if (trimmed) onJoin?.(trimmed)
  }

  return (
    <Screen label="Rejoindre par code" className="menu-screen" hints={[{ keys: 'Échap', label: 'Retour' }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="REJOINDRE" subtitle="Le code de la partie" />
        <form className="menu-screen__join" onSubmit={handleJoin}>
          <TextField label="Code de la partie" value={code} onChange={(event) => setCode(event.target.value)} />
          <Button type="submit" variant="primary" disabled={!onJoin || !trimmed}>
            {again ? 'REPRENDRE' : 'REJOINDRE'}
          </Button>
        </form>
        <p className="ui-note">Cinq caractères, donnés par l'hôte de la partie.</p>
        <Button className="ui-back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}

/** What is open to everybody right now. */
function PublicPage({ onJoin, onBack }: Pick<MultiplayerScreenProps, 'onJoin' | 'onBack'>) {
  const { rooms, failed } = usePublicRooms()

  useEscape(onBack)

  return (
    <Screen label="Parties publiques" className="menu-screen" hints={[{ keys: 'Échap', label: 'Retour' }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="PARTIES PUBLIQUES" subtitle="Rejoignez une escouade" />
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
                <Button size="small" disabled={!onJoin} onClick={() => onJoin?.(room.code)}>
                  REJOINDRE
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Button className="ui-back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}
