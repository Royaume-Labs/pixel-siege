import { useState } from 'react'
import type { Settings } from '../../shared/types/settings.ts'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { Panel } from '../components/panel.tsx'
import { ProfileBadge, type Profile } from '../components/profile-badge.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import type { Lobby } from '../hooks/use-lobby.ts'
import { SettingsScreen } from './settings-screen.tsx'

export interface LobbyScreenProps {
  lobby: Lobby
  profile?: Profile
  /** Follows the number of players. */
  difficultyLabel: string
  onStart: () => void
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  chatKey: string
  onLeave: () => void
}

/** Where the squad waits for the host to start, and comes back between runs. */
export function LobbyScreen({
  lobby,
  profile,
  difficultyLabel,
  onStart,
  settings,
  onSettingsChange,
  chatKey,
  onLeave,
}: LobbyScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  useEscape(settingsOpen ? undefined : onLeave)

  if (settingsOpen) {
    return (
      <SettingsScreen
        settings={settings}
        onChange={onSettingsChange}
        onBack={() => setSettingsOpen(false)}
      />
    )
  }

  return (
    <>
      <Screen
        label="Salon"
        className="lobby"
        hints={[
          { keys: chatKey, label: 'Tchat' },
          { keys: 'Échap', label: 'Quitter' },
        ]}
      >
        <Heading
          level={1}
          title="SALON"
          subtitle={`${lobby.players} joueur${lobby.players > 1 ? 's' : ''} · ${difficultyLabel}`}
        />
        <ol className="lobby__squad" aria-label="Escouade">
          {Array.from({ length: lobby.players }, (_, slot) => (
            <li key={slot} className="lobby__slot ui-panel">
              Joueur {slot + 1}
            </li>
          ))}
        </ol>
        <div className="lobby__bar">
          <Button className="ui-back" onClick={onLeave} autoFocus={!lobby.host}>
            QUITTER
          </Button>
          <Panel className="lobby__code">
            {lobby.host ? "Code d'invitation" : "En attente de l'hôte"}
            <strong>{lobby.code}</strong>
          </Panel>
          {lobby.host && (
            <Button autoFocus variant="primary" onClick={onStart}>
              LANCER LA PARTIE
            </Button>
          )}
        </div>
      </Screen>
      <ProfileBadge
        profile={profile}
        onSettings={() => setSettingsOpen(true)}
      />
    </>
  )
}
