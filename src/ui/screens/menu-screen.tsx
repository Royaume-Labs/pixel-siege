import type { Settings } from '@/shared/types/settings'
import { useState, type ReactNode } from 'react'
import { GameLogo } from '@/ui/components/game-logo'
import { InstallPrompt } from '@/ui/components/install-prompt'
import { ProfileBadge, type Profile } from '@/ui/components/profile-badge'
import { WAVES } from '@/game/data/waves'
import { BestiaryScreen } from '@/ui/screens/bestiary-screen'
import type { BestiaryEntry } from '@/ui/screens/bestiary-types'
import { DeploymentScreen, type MenuDifficulty } from '@/ui/screens/deployment-screen'
import { EntryMenu } from '@/ui/screens/entry-menu'
import { formatNumber } from '@/ui/screens/hud-format'
import { MultiplayerScreen, type MultiplayerScreenProps } from '@/ui/screens/multiplayer-screen'
import { SavedGamesScreen, type SavedGamesScreenProps } from '@/ui/screens/saved-games-screen'
import { SettingsScreen } from '@/ui/screens/settings-screen'
import { BestScore, StatisticsScreen } from '@/ui/screens/statistics-screen'
import { WardrobeScreen, type WardrobeScreenProps } from '@/ui/screens/wardrobe-screen'
import { SkinShopScreen, type SkinShopScreenProps } from '@/ui/screens/skin-shop-screen'
import { LockerScreen, type LockerScreenProps } from '@/ui/screens/locker-screen'

export interface MenuScreenProps {
  difficulties: MenuDifficulty[]
  onPlay: (choice: { difficulty: string }) => void
  savedGames?: SavedGamesScreenProps['games']
  onResumeGame?: (id: string) => void
  onDeleteGame?: (id: string) => void
  multiplayer?: Pick<MultiplayerScreenProps, 'onHost' | 'onJoin' | 'previousCode'>
  profile?: Profile
  /** Whether the theme of the menus is cut, and what cuts or restores it. */
  menuMuted?: boolean
  onMenuMusic?: () => void
  bestiary?: readonly BestiaryEntry[]
  bestScores?: BestScore[]
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  shop: Omit<SkinShopScreenProps, 'onBack'>
  locker: Omit<LockerScreenProps, 'onBack'>
  wardrobe: Omit<WardrobeScreenProps, 'saved' | 'onChange' | 'onBack'>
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
  menuMuted,
  onMenuMusic,
  bestScores = [],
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
  const home = () => setView('home')

  // Every menu keeps the player and the settings in its top right corner.
  const framed = (page: ReactNode) => (
    <>
      {page}
      <ProfileBadge profile={profile} onSettings={() => setView('settings')} menuMuted={menuMuted} onMenuMusic={onMenuMusic} />
    </>
  )

  if (view === 'settings') {
    return <SettingsScreen settings={settings} onChange={onSettingsChange} onBack={home} />
  }

  if (view === 'wardrobe') {
    return framed(<WardrobeScreen {...wardrobe} saved={savedWardrobe} onChange={onWardrobeChange} onBack={home} />)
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

  if (view === 'statistics') return framed(<StatisticsScreen difficulties={difficulties} bestScores={bestScores} onBack={home} />)

  if (view === 'saved' && onResumeGame && onDeleteGame) {
    return framed(<SavedGamesScreen games={savedGames} difficulties={difficulties} onResume={onResumeGame} onDelete={onDeleteGame} onBack={home} />)
  }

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
            onSelect: () => setView('solo'),
          },
          {
            label: 'MULTIJOUEUR',
            brief: 'Formez une escouade : rejoignez une partie publique, ou par code.',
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
        bestScores={bestScores}
        onBack={() => setView('mode')}
        onDeploy={() => onPlay({ difficulty })}
      />,
    )
  }

  if (view === 'multiplayer') {
    return framed(<MultiplayerScreen {...multiplayer} onBack={() => setView('mode')} />)
  }

  return framed(
    <>
      <EntryMenu
        key="home"
        label="Menu principal"
        level={1}
        title={<GameLogo />}
        intel={
          <>
            <span>Opération Royaume</span>
            <span>
              Chapitre <b>1</b>
            </span>
            <span>
              <b>{formatNumber(WAVES.total)}</b> vagues
            </span>
          </>
        }
        entries={[
          {
            label: 'JOUER',
            brief: "Survivez aux vagues. Tombez, et votre seconde chance s'achete.",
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
            label: 'STATISTIQUES',
            brief: "Jusqu'où sont allés les joueurs.",
            onSelect: () => setView('statistics'),
          },
        ]}
      />
      <InstallPrompt />
    </>,
  )
}
