import type { Settings } from '../../shared/types/settings.ts'
import { useState, type ReactNode } from 'react'
import { GameLogo } from '../components/game-logo.tsx'
import { InstallPrompt } from '../components/install-prompt.tsx'
import { ProfileBadge, type Profile } from '../components/profile-badge.tsx'
import { useChapterProgress } from '../hooks/use-chapter-progress.ts'
import { BestiaryScreen } from './bestiary-screen.tsx'
import type { BestiaryEntry } from './bestiary-types.ts'
import { ChaptersScreen } from './chapters-screen.tsx'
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
import { StatisticsScreen } from './statistics-screen.tsx'
import {
  WardrobeScreen,
  type Wardrobe,
  type WardrobeScreenProps,
} from './wardrobe-screen.tsx'
import {
  SkinShopScreen,
  type SkinShopScreenProps,
} from './skin-shop-screen.tsx'
import { LockerScreen, type LockerScreenProps } from './locker-screen.tsx'

export interface MenuScreenProps {
  difficulties: MenuDifficulty[]
  onPlay: (choice: { difficulty: string }) => void
  savedGames?: SavedGamesScreenProps['games']
  onResumeGame?: (id: string) => void
  onDeleteGame?: (id: string) => void
  multiplayer?: Pick<
    MultiplayerScreenProps,
    'onHost' | 'onJoin' | 'previousCode'
  >
  profile?: Profile
  bestiary?: readonly BestiaryEntry[]
  bestScores?: BestScore[]
  /** Waves of a whole chapter. */
  waves?: number
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  shop: Omit<SkinShopScreenProps, 'onBack'>
  locker: Omit<LockerScreenProps, 'onBack'>
  wardrobe: Wardrobe
  savedWardrobe: WardrobeScreenProps['saved']
  onWardrobeChange: WardrobeScreenProps['onChange']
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
  waves = 500,
  bestiary = [],
  settings,
  onSettingsChange,
  shop,
  locker,
  wardrobe,
  savedWardrobe,
  onWardrobeChange,
}: MenuScreenProps) {
  const [view, setView] = useState('home')
  const [difficulty, setDifficulty] = useState('normal')
  /** Where the chosen chapter leads: a solo run or the multiplayer screen. */
  const [mode, setMode] = useState('solo')
  const progress = useChapterProgress()
  const chooseChapter = (picked: string) => {
    setMode(picked)
    setView('chapters')
  }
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
        saved={savedWardrobe}
        onChange={onWardrobeChange}
        onBack={home}
      />,
    )
  }

  if (view === 'shop') {
    return framed(<SkinShopScreen {...shop} onBack={home} />)
  }

  if (view === 'locker') {
    return framed(<LockerScreen {...locker} onBack={home} />)
  }

  if (view === 'bestiary') {
    return framed(<BestiaryScreen zombies={bestiary} onBack={home} />)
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

  if (view === 'statistics') return framed(<StatisticsScreen onBack={home} />)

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
            brief: 'Seul contre les vagues, à la difficulté de votre choix.',
            onSelect: () => chooseChapter('solo'),
          },
          {
            label: 'MULTIJOUEUR',
            brief: 'Formez une escouade : hébergez ou rejoignez par code.',
            onSelect: () => chooseChapter('multiplayer'),
          },
        ]}
      />,
    )
  }

  if (view === 'chapters') {
    return framed(
      <ChaptersScreen
        progress={progress}
        waves={waves}
        onPick={() => setView(mode)}
        onBack={() => setView('mode')}
      />,
    )
  }

  if (view === 'solo') {
    return framed(
      <DeploymentScreen
        difficulties={difficulties}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        bestScores={bestScores}
        onBack={() => setView('chapters')}
        onDeploy={() => onPlay({ difficulty })}
      />,
    )
  }

  if (view === 'multiplayer') {
    return framed(
      <MultiplayerScreen {...multiplayer} onBack={() => setView('chapters')} />,
    )
  }

  return framed(
    <>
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
            brief: 'Composez votre soldat ou choisissez un skin.',
            onSelect: () => setView('wardrobe'),
          },
          {
            label: 'CASIER',
            brief: 'Équipez vos skins et voyez-les en main.',
            onSelect: () => setView('locker'),
          },
          // Skins are only sold for real ROY.
          ...(shop.account?.currency === 'roy'
            ? [
                {
                  label: 'BOUTIQUE',
                  brief: 'Des skins pour vos armes.',
                  onSelect: () => setView('shop'),
                },
              ]
            : []),
          {
            label: 'BESTIAIRE',
            brief: 'Les zombies que vous avez rencontrés.',
            onSelect: () => setView('bestiary'),
          },
          {
            label: 'RECORDS',
            brief: 'Vos meilleurs scores par difficulté.',
            onSelect: () => setView('records'),
          },
          {
            label: 'STATISTIQUES',
            brief: 'Jusqu’où sont allés les joueurs.',
            onSelect: () => setView('statistics'),
          },
          {
            label: 'CRÉDITS',
            brief: 'Qui a construit le siège.',
            onSelect: () => setView('credits'),
          },
        ]}
      />
      <InstallPrompt />
    </>,
  )
}
