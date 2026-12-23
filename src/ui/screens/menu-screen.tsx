import { useState } from 'react'
import { randomSeed } from '../../shared/utils/random-seed.ts'
import { ControlsSheet } from './controls-sheet.tsx'
import { CreditsScreen } from './credits-screen.tsx'
import { DeploymentScreen } from './deployment-screen.tsx'
import { EntryMenu } from './entry-menu.tsx'
import { MultiplayerScreen } from './multiplayer-screen.tsx'
import { RecordsScreen } from './records-screen.tsx'
import { SettingsScreen } from './settings-screen.tsx'
import { WardrobeScreen } from './wardrobe-screen.tsx'

/**
 * Main menu flow: home, mode choice, then solo deployment or multiplayer.
 *
 * @param {{
 *   difficulties: {
 *     id: string,
 *     label: string,
 *     weapons: string[],
 *     count: number,
 *     health: number,
 *     damage: number,
 *     loot: number,
 *     score: number,
 *   }[],
 *   onPlay: (choice: { seed: string, difficulty: string }) => void,
 *   multiplayer?: { onHost?: () => void, onJoin?: (code: string) => void },
 *   bestScores?: { difficulty: string, score: number }[],
 *   settings: object,
 *   onSettingsChange: (settings: object) => void,
 *   wardrobe: object,
 *   appearance: object,
 *   onAppearanceChange: (appearance: object) => void,
 * }} props Stats are multipliers of the normal difficulty. `multiplayer`
 *   stays empty until the session layer exists.
 */
export function MenuScreen({
  difficulties,
  onPlay,
  multiplayer,
  bestScores = [],
  settings,
  onSettingsChange,
  wardrobe,
  appearance,
  onAppearanceChange,
}: {
    difficulties: {
      id: string
      label: string
      weapons: string[]
      count: number
      health: number
      damage: number
      loot: number
      score: number
    }[]
    onPlay: (choice: { seed: string; difficulty: string }) => void
    multiplayer?: { onHost?: () => void; onJoin?: (code: string) => void }
    bestScores?: { difficulty: string; score: number }[]
    settings: object
    onSettingsChange: (settings: object) => void
    wardrobe: object
    appearance: object
    onAppearanceChange: (appearance: object) => void
  }) {
  const [view, setView] = useState('home')
  const [difficulty, setDifficulty] = useState('normal')
  const [seed, setSeed] = useState('')
  const [controlsOpen, setControlsOpen] = useState(false)

  const home = () => setView('home')

  if (view === 'settings') {
    return (
      <SettingsScreen
        settings={settings}
        onChange={onSettingsChange}
        onBack={home}
      />
    )
  }

  if (view === 'wardrobe') {
    return (
      <WardrobeScreen
        {...wardrobe}
        appearance={appearance}
        onChange={onAppearanceChange}
        onBack={home}
      />
    )
  }

  if (view === 'records') {
    return (
      <RecordsScreen
        difficulties={difficulties}
        bestScores={bestScores}
        onBack={home}
      />
    )
  }

  if (view === 'credits') return <CreditsScreen onBack={home} />

  if (view === 'mode') {
    return (
      <EntryMenu
        key="mode"
        label="Choix du mode"
        title="JOUER"
        subtitle="Choisissez votre mode"
        onBack={home}
        entries={[
          {
            label: 'SOLO',
            brief: 'Seul contre les vagues. Votre carte, votre difficulté.',
            onSelect: () => setView('solo'),
          },
          {
            label: 'MULTIJOUEUR',
            brief: 'Formez une escouade : hébergez ou rejoignez par code.',
            onSelect: () => setView('multiplayer'),
          },
        ]}
      />
    )
  }

  if (view === 'solo') {
    return (
      <DeploymentScreen
        difficulties={difficulties}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        seed={seed}
        onSeedChange={setSeed}
        bestScores={bestScores}
        onBack={() => setView('mode')}
        onDeploy={() =>
          onPlay({
            seed: seed.trim().toUpperCase() || randomSeed(),
            difficulty,
          })
        }
      />
    )
  }

  if (view === 'multiplayer') {
    return <MultiplayerScreen {...multiplayer} onBack={() => setView('mode')} />
  }

  return (
    <EntryMenu
      key="home"
      label="Menu principal"
      level={1}
      title={
        <>
          PIXEL SIEGE <span className="ui-title__accent">3D</span>
        </>
      }
      subtitle="Opération Royaume"
      entries={[
        {
          label: 'JOUER',
          brief: 'Dix vagues. Une seule vie. Tenez la position.',
          onSelect: () => setView('mode'),
        },
        {
          label: 'COMMANDES',
          brief: 'Clavier et souris : tout savoir avant le combat.',
          onSelect: () => setControlsOpen(true),
        },
        {
          label: 'VESTIAIRE',
          brief: 'Silhouette, cheveux et équipement de votre soldat.',
          onSelect: () => setView('wardrobe'),
        },
        {
          label: 'PARAMÈTRES',
          brief: 'Audio, contrôles et affichage.',
          onSelect: () => setView('settings'),
        },
        {
          label: 'RECORDS',
          brief: 'Vos meilleurs scores par difficulté.',
          onSelect: () => setView('records'),
        },
        {
          label: 'CRÉDITS',
          brief: 'Qui a construit le siège.',
          onSelect: () => setView('credits'),
        },
      ]}
    >
      {controlsOpen && <ControlsSheet onClose={() => setControlsOpen(false)} />}
    </EntryMenu>
  )
}
