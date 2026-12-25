import { useState } from 'react'
import type { Settings } from '../../shared/types/settings.ts'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { Panel } from '../components/panel.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import type { Lobby } from '../hooks/use-lobby.ts'
import { SettingsScreen } from './settings-screen.tsx'

export interface LobbyScreenProps {
  lobby: Lobby
  difficulties: { id: string; label: string }[]
  difficulty: string
  onDifficultyChange: (difficulty: string) => void
  onStart: () => void
  voiceEnabled: boolean
  onToggleVoice: () => void
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  chatKey: string
  onLeave: () => void
  /** Present when the host has a saved game to take up again. */
  onResumeLast?: () => void
}

/** Where players wait for the host to start, and come back between runs. */
export function LobbyScreen({
  lobby,
  difficulties,
  difficulty,
  onDifficultyChange,
  onStart,
  voiceEnabled,
  onToggleVoice,
  settings,
  onSettingsChange,
  chatKey,
  onLeave,
  onResumeLast,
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
    <Screen
      label="Salon"
      className="menu-screen"
      hints={[
        { keys: chatKey, label: 'Tchat' },
        { keys: 'Échap', label: 'Quitter' },
      ]}
    >
      <div className="menu-screen__column">
        <Heading
          title="SALON"
          subtitle={
            lobby.players > 1 ? `${lobby.players} joueurs` : 'Vous êtes seul'
          }
        />
        {lobby.host && (
          <>
            <OptionGroup
              legend="Difficulté"
              options={difficulties.map(({ id, label }) => ({
                value: id,
                label,
              }))}
              value={difficulty}
              onChange={onDifficultyChange}
            />
            <Button autoFocus variant="primary" onClick={onStart}>
              LANCER LA PARTIE
            </Button>
            {onResumeLast && (
              <Button onClick={onResumeLast}>
                REPRENDRE MA DERNIÈRE PARTIE
              </Button>
            )}
          </>
        )}
        <Button aria-pressed={voiceEnabled} onClick={onToggleVoice}>
          {voiceEnabled ? 'COUPER LE VOCAL' : 'ACTIVER LE VOCAL'}
        </Button>
        <Button onClick={() => setSettingsOpen(true)}>PARAMÈTRES</Button>
        <Button autoFocus={!lobby.host} onClick={onLeave}>
          QUITTER
        </Button>
      </div>
      <Panel className="menu-screen__brief">
        <h2 className="menu-screen__brief-title">{lobby.code}</h2>
        <p>
          {lobby.host
            ? 'Donnez ce code à vos coéquipiers.'
            : "En attente de l'hôte."}
        </p>
      </Panel>
    </Screen>
  )
}
