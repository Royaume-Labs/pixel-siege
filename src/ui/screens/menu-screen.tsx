import type { Settings } from "@/shared/types/settings"
import { Fragment, lazy, Suspense, useEffect, useState, type ReactNode } from "react"
import { outfitByKey, outfitKey } from "@/game/data/wardrobe"
import type { Standing } from "@/game/data/progression"
import type { Quests } from "@/ui/hooks/use-quests"
import { Button } from "@/ui/components/button"
import { useBoostsLeft, BoostsScreen, type BoostsScreenProps } from "@/ui/screens/boosts-screen"
import { BoostChip } from "@/ui/components/boost-chip"
import { GiftAnnouncement } from "@/ui/components/gift-announcement"
import { InstallPrompt } from "@/ui/components/install-prompt"
import { Screen } from "@/ui/components/screen"
import { TopNav, type NavItem, type Profile } from "@/ui/components/top-nav"
import { UpdatePrompt } from "@/ui/components/update-prompt"
import { useGiftNotice } from "@/ui/hooks/use-gift-notice"
import { useUnreadRelease } from "@/ui/hooks/use-unread-release"
import type { SaveEntry } from "@/ui/hooks/use-saved-games"
import { BestiaryScreen } from "@/ui/screens/bestiary-screen"
import type { BestiaryEntry } from "@/ui/screens/bestiary-types"
import { ChangelogScreen } from "@/ui/screens/changelog-screen"
import { DeploymentScreen, type MenuDifficulty } from "@/ui/screens/deployment-screen"
import { QuestsPanel } from "@/ui/components/quests-panel"
import { RunInProgress } from "@/ui/components/run-in-progress"
import { KeepGameScreen } from "@/ui/screens/keep-game-screen"
import type { DevToolsScreenProps } from "@/ui/screens/dev-tools-screen"
import { LockerScreen, type LockerScreenProps } from "@/ui/screens/locker-screen"
import { MultiplayerScreen, type MultiplayerScreenProps } from "@/ui/screens/multiplayer-screen"
import { SettingsScreen } from "@/ui/screens/settings-screen"
import { ShopScreen, type ShopScreenProps } from "@/ui/screens/shop-screen"
import { BestScore, StatisticsScreen } from "@/ui/screens/statistics-screen"
import type { WeaponTrophy } from "@/ui/screens/trophies-screen"
import { WardrobeScreen, type WardrobeScreenProps } from "@/ui/screens/wardrobe-screen"

export interface MenuScreenProps {
  difficulties: MenuDifficulty[]
  onPlay: (choice: { difficulty: string }) => void
  /** The solo runs saved on the server, the latest first: none, the one under way, or several to choose from. */
  savedGames?: readonly SaveEntry[]
  onResumeGame?: (id: string) => void
  onDeleteGame?: (id: string) => void
  multiplayer?: Pick<MultiplayerScreenProps, "onHost" | "onJoin" | "previousCode">
  profile?: Profile
  /** The difficulties the level of the player opens; absent without a profile. */
  openDifficulties?: readonly string[]
  /** The weapons the class in use carries into a run, for the deployment to say; absent without a profile, and the difficulty's own are said, as before. */
  deploymentWeapons?: readonly string[]
  /** The boosts of XP, read on their page of the home, opened by the entry of the home. */
  boosts?: BoostsScreenProps["boosts"]
  /** Whether the theme of the menus is cut, and what cuts or restores it. */
  menuMuted?: boolean
  onMenuMusic?: () => void
  bestiary?: readonly BestiaryEntry[]
  bestScores?: BestScore[]
  trophies?: readonly WeaponTrophy[]
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  shop: Omit<ShopScreenProps, "onBack">
  locker: Omit<LockerScreenProps, "onBack">
  /** The tools of development, in a development build alone: the standing of the owner and the way to read the profile again. */
  dev?: Omit<DevToolsScreenProps, "onBack">
  /** Told the page open of the menu, `home` included: the panorama is drawn behind none of the casier. */
  onViewChange?: (view: string) => void
  wardrobe: Omit<WardrobeScreenProps, "saved" | "onChange" | "onBack">
  /** Where the player stands, as the server says it: what comes next on the home; absent for a player not signed in. */
  standing?: Standing
  /** The quests of the day, read once the player is signed in. */
  quests?: Quests
  savedWardrobe: WardrobeScreenProps["saved"]
  onWardrobeChange: WardrobeScreenProps["onChange"]
}

const DevTools = import.meta.env.DEV ? lazy(() => import("@/ui/screens/dev-tools-screen")) : null

/**
 * The home: the quests of the day on the top left, the panorama alone in
 * the middle, the way into a game on the bottom
 * left with the salons under it, the boosts on the bottom right. Nothing
 * scrolls: all of it holds in the screen. A run is started when none is under
 * way, taken up again when one is saved, and chosen among several before
 * either: never both. The soldier is not shown here.
 */
const HomeScreen = ({
  quests,
  standing,
  saved,
  update,
  gift,
  chip,
  onStart,
  onResume,
  onChoose,
  onSalons,
  onClaim,
}: {
  quests?: MenuScreenProps["quests"]
  standing?: MenuScreenProps["standing"]
  saved: readonly SaveEntry[]
  /** A release the player has not read, said under the ways into a game. */
  update?: ReactNode
  /** A skin given, said over the home as a wave is. */
  gift?: ReactNode
  /** The chip of the XP boost, bottom right. */
  chip?: ReactNode
  onStart: () => void
  onResume: () => void
  onChoose: () => void
  /** The salons: the multiplayer page. */
  onSalons: () => void
  /** Takes the reward of a finished quest. */
  onClaim: (id: string) => void
}) => (
  <Screen label="Menu principal" className="home-screen">
    <div className="relative flex h-full w-full flex-col items-start justify-between gap-8 overflow-hidden">
      {(quests || standing) && <QuestsPanel quests={quests ?? null} standing={standing} onClaim={onClaim} />}
      <div className="flex w-full max-w-340 flex-col items-start gap-8">
        <h1 className="ui-heading__kicker">Menu principal</h1>
        {saved.length === 1 && <RunInProgress run={saved[0]!} />}
        {saved.length > 1 ? (
          <Button variant="primary" className="w-full" onClick={onChoose}>
            CHOISIR LA PARTIE À GARDER
          </Button>
        ) : saved.length === 1 ? (
          <Button variant="primary" className="w-full" onClick={onResume}>
            REPRENDRE MA PARTIE
          </Button>
        ) : (
          <Button variant="primary" className="w-full" onClick={onStart}>
            DÉMARRER UNE PARTIE
          </Button>
        )}
        <Button size="small" onClick={onSalons}>
          MULTIJOUEUR
        </Button>
        {update}
      </div>
    </div>
    {chip}
    <InstallPrompt />
    {gift}
  </Screen>
)

/**
 * Main menu flow: home, mode choice, then solo deployment or multiplayer.
 *
 * Stats are multipliers of the normal difficulty. `multiplayer`
 *   stays empty until the session layer exists.
 */
export const MenuScreen = ({
  difficulties,
  onPlay,
  savedGames = [],
  onResumeGame,
  onDeleteGame,
  multiplayer,
  profile,
  standing,
  quests,
  openDifficulties,
  deploymentWeapons,
  boosts,
  menuMuted,
  onMenuMusic,
  bestScores = [],
  trophies = [],
  bestiary = [],
  settings,
  onSettingsChange,
  shop,
  locker,
  dev,
  onViewChange,
  wardrobe,
  savedWardrobe,
  onWardrobeChange,
}: MenuScreenProps) => {
  const [view, setView] = useState(() => (new URLSearchParams(window.location.search).has("updates") ? "updates" : "home"))
  const [difficulty, setDifficulty] = useState("normal")
  const home = () => setView("home")
  const boostsLeft = useBoostsLeft(boosts)

  useEffect(() => {
    onViewChange?.(view)
  }, [view, onViewChange])
  /** Counts the entries of the navigation: entered again, a page starts over and the section it had open is closed. */
  const [visit, setVisit] = useState(0)
  const go = (view: Parameters<typeof setView>[0]) => {
    setVisit((count) => count + 1)
    setView(view)
  }

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname)
  }, [])
  const canShop = shop.weapons.account?.currency === "roy"
  const { release, prompt, markRead, markLater } = useUnreadRelease()
  /** The skins given and not said yet: said on the home once, then taken or put off for good. */
  const gifts = (shop.character.account?.unsaid ?? shop.character.account?.gifts ?? []).flatMap((key) => outfitByKey(key) ?? [])

  const notice = useGiftNotice(gifts.map(outfitKey))
  /** The gift whose page the shop opens on, when it is taken from the home. */
  const [atGift, setAtGift] = useState<string | undefined>()

  // The notes opened by any way are notes read.
  useEffect(() => {
    if (view === "updates") markRead()
  }, [view, markRead])

  const items: NavItem[] = [
    {
      label: "MULTIJOUEUR",
      active: view === "multiplayer",
      onSelect: () => go("multiplayer"),
    },
    {
      label: "VESTIAIRE",
      active: view === "wardrobe",
      onSelect: () => go("wardrobe"),
    },
    {
      label: "CASIER",
      active: view === "locker",
      onSelect: () => go("locker"),
    },
    // Skins are only sold for real ROY.
    ...(canShop
      ? [
          {
            label: "BOUTIQUE",
            active: view === "shop",
            shine: true,
            onSelect: () => go("shop"),
          },
        ]
      : []),
    {
      label: "BESTIAIRE",
      active: view === "bestiary",
      onSelect: () => go("bestiary"),
    },
    {
      label: "STATISTIQUES",
      active: view === "statistics",
      onSelect: () => go("statistics"),
    },
    // The tools of the owner: a development build alone, and a player signed in.
    ...(DevTools && dev && profile
      ? [
          {
            label: "DEV",
            active: view === "dev",
            onSelect: () => go("dev"),
          },
        ]
      : []),
  ]

  const framed = (page: ReactNode) => (
    <Fragment key={visit}>
      <TopNav
        profile={profile}
        items={items}
        onHome={home}
        onSettings={() => setView("settings")}
        onUpdates={() => setView("updates")}
        unreadUpdates={release ? 1 : 0}
        menuMuted={menuMuted}
        onMenuMusic={onMenuMusic}
      />
      {page}
    </Fragment>
  )

  if (view === "settings") {
    return framed(<SettingsScreen settings={settings} onChange={onSettingsChange} onBack={home} />)
  }

  if (view === "updates") {
    return framed(<ChangelogScreen onBack={home} />)
  }

  if (view === "wardrobe") {
    return framed(<WardrobeScreen {...wardrobe} saved={savedWardrobe} onChange={onWardrobeChange} onBack={home} />)
  }

  if (view === "shop") {
    return framed(
      <ShopScreen
        {...shop}
        at={atGift}
        onBack={() => {
          setAtGift(undefined)
          home()
        }}
      />,
    )
  }

  if (view === "locker") {
    return framed(<LockerScreen {...locker} createShowcase={locker.createShowcase ?? shop.createShowcase} onBack={home} />)
  }

  if (view === "bestiary") {
    return framed(<BestiaryScreen zombies={bestiary} onBack={home} />)
  }

  if (view === "boosts" && boosts) {
    return framed(<BoostsScreen boosts={boosts} onBack={home} />)
  }

  if (view === "statistics") return framed(<StatisticsScreen difficulties={difficulties} bestScores={bestScores} weapons={trophies} onBack={home} />)

  if (view === "dev" && DevTools && dev) {
    return framed(
      <Suspense fallback={null}>
        <DevTools {...dev} onBack={home} />
      </Suspense>,
    )
  }

  // Only a home that can take a run up again, and forget one, holds the runs saved.
  const saved = onResumeGame && onDeleteGame ? savedGames : []

  if (view === "keep" && onDeleteGame && saved.length > 1) {
    return framed(
      <KeepGameScreen
        games={saved}
        difficulties={difficulties}
        onKeep={(id) => {
          for (const { id: other } of saved) if (other !== id) onDeleteGame(other)

          home()
        }}
        onBack={home}
      />,
    )
  }

  if (view === "solo") {
    return framed(
      <DeploymentScreen
        difficulties={difficulties}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        bestScores={bestScores}
        openDifficulties={openDifficulties}
        loadout={deploymentWeapons}
        onBack={home}
        onDeploy={() => onPlay({ difficulty })}
      />,
    )
  }

  if (view === "multiplayer") {
    return framed(<MultiplayerScreen {...multiplayer} onBack={home} />)
  }

  return framed(
    <HomeScreen
      chip={boosts && <BoostChip boosts={boosts} left={boostsLeft} onOpen={() => go("boosts")} />}
      quests={quests}
      standing={standing}
      onClaim={(id: string) => void quests?.claim(id)}
      onSalons={() => go("multiplayer")}
      saved={saved}
      update={release && prompt ? <UpdatePrompt release={release} onRead={() => setView("updates")} onLater={markLater} /> : undefined}
      onStart={() => setView("solo")}
      onResume={() => saved[0] && onResumeGame?.(saved[0].id)}
      onChoose={() => setView("keep")}
      gift={
        notice.show && gifts.length > 0 ? (
          <GiftAnnouncement
            names={gifts.map(({ name }) => name)}
            onTake={() => {
              setAtGift(outfitKey(gifts[0]!))
              setView("shop")
            }}
            onLater={() => {
              notice.later()
              shop.character.onSeeGifts()
            }}
          />
        ) : undefined
      }
    />,
  )
}
