import type { Settings } from '../../shared/types/settings.ts'
import { useState, type ReactNode } from 'react'
import { GameLogo } from '../components/game-logo.tsx'
import { ProfileBadge, type Profile } from '../components/profile-badge.tsx'
import { randomSeed } from '../../shared/utils/random-seed.ts'
import { CreditsScreen } from './credits-screen.tsx'
import { DeploymentScreen, type MenuDifficulty } from './deployment-screen.tsx'
import { EntryMenu } from './entry-menu.tsx'
import {
  MultiplayerScreen,
  type MultiplayerScreenProps,
} from './multiplayer-screen.tsx'
import { RecordsScreen, type BestScore } from './records-screen.tsx'
import {
  SavedGamesScreen,
  type SavedGamesScreenProps,
} from './saved-games-screen.tsx'
import { SettingsScreen } from './settings-screen.tsx'
import {
  WardrobeScreen,
  type Appearance,
  type Wardrobe,
  type WardrobeScreenProps,
} from './wardrobe-screen.tsx'

export interface MenuScreenProps extends Pick<
  WardrobeScreenProps,
  'appearance'
> {
  difficulties: MenuDifficulty[]
  onPlay: (choice: { seed: string; difficulty: string }) => void
  savedGames?: SavedGamesScreenProps['games']
  onResumeGame?: (id: string) => void
  onDeleteGame?: (id: string) => void
  multiplayer?: Pick<MultiplayerScreenProps, 'onHost' | 'onJoin'>
  profile?: Profile
  bestScores?: BestScore[]
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  wardrobe: Wardrobe
  onAppearanceChange: (appearance: Appearance) => void
}

/**
 * Main menu flow: home, mode choice, then solo deployment or multiplayer.
 *
 * Stats are multipliers of the normal difficulty. `multiplayer`
 *   stays empty until the session layer exists.
 */
export function MenuScreen({
  difficulties,
  onPlay,
  savedGames = [],
  onResumeGame,
  onDeleteGame,
  multiplayer,
  profile,
  bestScores = [],
  settings,
  onSettingsChange,
  wardrobe,
  appearance,
  onAppearanceChange,
}: MenuScreenProps) {
  const [view, setView] = useState('home')
  const [difficulty, setDifficulty] = useState('normal')
  const [seed, setSeed] = useState('')
  const home = () => setView('home')

  // Every menu keeps the player and the settings in its top right corner.
  const framed = (page: ReactNode) => (
    <>
      {page}
      <ProfileBadge profile={profile} onSettings={() => setView('settings')} />
    </>
  )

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
    return framed(
      <WardrobeScreen
        {...wardrobe}
        appearance={appearance}
        onChange={onAppearanceChange}
        onBack={home}
      />,
    )
  }

  if (view === 'records') {
    return framed(
      <RecordsScreen
        difficulties={difficulties}
        bestScores={bestScores}
        onBack={home}
      />,
    )
  }

  if (view === 'saved' && onResumeGame && onDeleteGame) {
    return framed(
      <SavedGamesScreen
        games={savedGames}
        difficulties={difficulties}
        onResume={onResumeGame}
        onDelete={onDeleteGame}
        onBack={home}
      />,
    )
  }

  if (view === 'credits') return framed(<CreditsScreen onBack={home} />)

  if (view === 'mode') {
    return framed(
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
      />,
    )
  }

  if (view === 'solo') {
    return framed(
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
      />,
    )
  }

  if (view === 'multiplayer') {
    return framed(
      <MultiplayerScreen {...multiplayer} onBack={() => setView('mode')} />,
    )
  }

  return framed(
    <EntryMenu
      key="home"
      label="Menu principal"
      level={1}
      title={<GameLogo />}
      entries={[
        {
          label: 'JOUER',
          brief:
            'Survivez aux vagues avec trois seconds souffles. Tenez la position.',
          onSelect: () => setView('mode'),
        },
        ...(savedGames.length > 0
          ? [
              {
                label: 'REPRENDRE',
                brief: 'Vos parties en cours, là où vous les avez laissées.',
                onSelect: () => setView('saved'),
              },
            ]
          : []),
        {
          label: 'VESTIAIRE',
          brief: 'Silhouette, cheveux et équipement de votre soldat.',
          onSelect: () => setView('wardrobe'),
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
    />,
  )
}
