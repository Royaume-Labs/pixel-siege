import type { Settings } from '@/shared/types/settings'
import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/ui/components/button'
import { InstallPrompt } from '@/ui/components/install-prompt'
import { Screen } from '@/ui/components/screen'
import { TopNav, type NavItem, type Profile } from '@/ui/components/top-nav'
import { BestiaryScreen } from '@/ui/screens/bestiary-screen'
import type { BestiaryEntry } from '@/ui/screens/bestiary-types'
import { ChangelogScreen } from '@/ui/screens/changelog-screen'
import { DeploymentScreen, type MenuDifficulty } from '@/ui/screens/deployment-screen'
import { HomeHero, type HeroPreview } from '@/ui/screens/home-hero'
import { LockerScreen, type LockerScreenProps } from '@/ui/screens/locker-screen'
import { MultiplayerScreen, type MultiplayerScreenProps } from '@/ui/screens/multiplayer-screen'
import { SavedGamesScreen, type SavedGamesScreenProps } from '@/ui/screens/saved-games-screen'
import { SettingsScreen } from '@/ui/screens/settings-screen'
import { SkinShopScreen, type SkinShopScreenProps } from '@/ui/screens/skin-shop-screen'
import { BestScore, StatisticsScreen } from '@/ui/screens/statistics-screen'
import { WardrobeScreen, type WardrobeScreenProps } from '@/ui/screens/wardrobe-screen'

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
  /** The soldier walking on the home screen, dressed with `savedWardrobe`. */
  hero?: { createPreview?: (canvas: HTMLCanvasElement) => Promise<HeroPreview> }
  savedWardrobe: WardrobeScreenProps['saved']
  onWardrobeChange: WardrobeScreenProps['onChange']
}

/** The home: the ways into a solo run on the left, the soldier of the player on the right. */
function HomeScreen({
  hero,
  look,
  canResume,
  onStart,
  onResume,
}: {
  hero?: MenuScreenProps['hero']
  look: WardrobeScreenProps['saved']['look']
  canResume: boolean
  onStart: () => void
  onResume: () => void
}) {
  return (
    <Screen label="Menu principal" className="home-screen">
      <div className="home-screen__intro">
        <h1 className="ui-heading__kicker">Menu principal</h1>
        <div className="home-screen__actions">
          {canResume ? (
            <>
              <Button variant="primary" onClick={onResume}>
                REPRENDRE
              </Button>
              <Button onClick={onStart}>DÉMARRER UNE PARTIE</Button>
            </>
          ) : (
            <Button variant="primary" onClick={onStart}>
              DÉMARRER UNE PARTIE
            </Button>
          )}
        </div>
      </div>
      <HomeHero createPreview={hero?.createPreview} look={look} />
      <InstallPrompt />
    </Screen>
  )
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
  hero,
  savedWardrobe,
  onWardrobeChange,
}: MenuScreenProps) {
  const [view, setView] = useState(() => (new URLSearchParams(window.location.search).has('updates') ? 'updates' : 'home'))
  const [difficulty, setDifficulty] = useState('normal')
  const home = () => setView('home')

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }, [])
  const canShop = shop.account?.currency === 'roy'

  const items: NavItem[] = [
    {
      label: 'MULTIJOUEUR',
      active: view === 'multiplayer',
      onSelect: () => setView('multiplayer'),
    },
    {
      label: 'VESTIAIRE',
      active: view === 'wardrobe',
      onSelect: () => setView('wardrobe'),
    },
    {
      label: 'CASIER',
      active: view === 'locker',
      onSelect: () => setView('locker'),
    },
    // Skins are only sold for real ROY.
    ...(canShop
      ? [
          {
            label: 'BOUTIQUE',
            active: view === 'shop',
            onSelect: () => setView('shop'),
          },
        ]
      : []),
    {
      label: 'BESTIAIRE',
      active: view === 'bestiary',
      onSelect: () => setView('bestiary'),
    },
    {
      label: 'STATISTIQUES',
      active: view === 'statistics',
      onSelect: () => setView('statistics'),
    },
  ]

  const framed = (page: ReactNode) => (
    <>
      <TopNav
        profile={profile}
        items={items}
        onHome={home}
        onSettings={() => setView('settings')}
        onUpdates={() => setView('updates')}
        menuMuted={menuMuted}
        onMenuMusic={onMenuMusic}
      />
      {page}
    </>
  )

  if (view === 'settings') {
    return framed(<SettingsScreen settings={settings} onChange={onSettingsChange} onBack={home} />)
  }

  if (view === 'updates') {
    return framed(<ChangelogScreen onBack={home} />)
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

  if (view === 'solo') {
    return framed(
      <DeploymentScreen
        difficulties={difficulties}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        bestScores={bestScores}
        onBack={home}
        onDeploy={() => onPlay({ difficulty })}
      />,
    )
  }

  if (view === 'multiplayer') {
    return framed(<MultiplayerScreen {...multiplayer} onBack={home} />)
  }

  return framed(
    <HomeScreen
      hero={hero}
      look={savedWardrobe.look}
      canResume={savedGames.length > 0 && !!onResumeGame && !!onDeleteGame}
      onStart={() => setView('solo')}
      onResume={() => setView('saved')}
    />,
  )
}
