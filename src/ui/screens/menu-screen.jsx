import { useState } from 'react'
import { randomSeed } from '../../shared/utils/random-seed.js'
import { ControlsSheet } from './controls-sheet.jsx'
import { DeploymentScreen } from './deployment-screen.jsx'
import { EntryMenu } from './entry-menu.jsx'
import { MultiplayerScreen } from './multiplayer-screen.jsx'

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
 * }} props Stats are multipliers of the normal difficulty. `multiplayer`
 *   stays empty until the session layer exists.
 */
export function MenuScreen({
  difficulties,
  onPlay,
  multiplayer,
  bestScores = [],
}) {
  const [view, setView] = useState('home')
  const [difficulty, setDifficulty] = useState('normal')
  const [seed, setSeed] = useState('')
  const [controlsOpen, setControlsOpen] = useState(false)

  if (view === 'mode') {
    return (
      <EntryMenu
        key="mode"
        label="Choix du mode"
        title="JOUER"
        subtitle="Choisissez votre mode"
        onBack={() => setView('home')}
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
        { label: 'PARAMÈTRES' },
        { label: 'RECORDS' },
        { label: 'CRÉDITS' },
      ]}
    >
      {controlsOpen && <ControlsSheet onClose={() => setControlsOpen(false)} />}
    </EntryMenu>
  )
}
