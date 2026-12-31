import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { bestiaryEntries } from "@/app/bestiary-view"
import { hudSnapshot } from "@/app/hud-snapshot"
import { MAP_SEED, MENU_DIFFICULTIES } from "@/app/menu-data"
import { devToolsProps, lockerProps, shopProps } from "@/app/menu-props"
import { carriedOn, classKitOf, runProfileOf } from "@/app/profile-run"
import { RunEnd } from "@/app/run-end"
import { RunPause } from "@/app/run-pause"
import { reportSaveError, RunSaves } from "@/app/run-saves"
import { TalkLayer } from "@/app/talk-layer"
import { useGame } from "@/app/use-game"
import { useGameSettings } from "@/app/use-game-settings"
import { useProgression } from "@/app/use-progression"
import { DROP_SEEN, useRunFlow } from "@/app/use-run-flow"
import { useRunRecords } from "@/app/use-run-records"
import { useRoomCode } from "@/app/use-room-code"
import * as previews from "@/game/core/game-previews"
import { useTalk } from "@/app/use-talk"
import { useWardrobeSale } from "@/app/use-wardrobe-sale"
import { GAME_STATES } from "@/game/core/constants"
import { DIFFICULTIES, difficultyAbove, squadDifficulty } from "@/game/data/difficulties"
import { WEAPONS } from "@/game/data/weapons"
import { createModelShowcase } from "@/game/render/model-showcase"
import { RoyWallet } from "@/game/net/roy-wallet"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import type { BindableAction } from "@/shared/constants/controls"
import { DiscoveryPopup } from "@/ui/components/discovery-popup"
import { LevelUpPopup } from "@/ui/components/level-up-popup"
import { DropOverlay, NightVision } from "@/ui/components/drop-overlay"
import { Panorama } from "@/ui/components/panorama"
import { RotateScreen } from "@/ui/components/rotate-screen"
import { SecondChanceOffer } from "@/ui/components/second-chance-offer"
import { talkHintOptions, talkHints } from "@/ui/components/talk-hints-keys"
import { UpdateBanner } from "@/ui/components/update-banner"
import { MousePrompt } from "@/ui/components/mouse-prompt"
import { usePointerLocked } from "@/ui/hooks/use-pointer-locked"
import { TouchControls } from "@/ui/components/touch-controls"
import { useBestScores } from "@/ui/hooks/use-best-scores"
import { useBestiary } from "@/ui/hooks/use-bestiary"
import { useCrates } from "@/ui/hooks/use-crates"
import { useBoosts } from "@/ui/hooks/use-boosts"
import { useQuests } from "@/ui/hooks/use-quests"
import type { DiscordProfile } from "@/ui/hooks/use-discord-session"
import { useDropMusic } from "@/ui/hooks/use-drop-music"
import { useGameState } from "@/ui/hooks/use-game-state"
import { tellGpu } from "@/ui/hooks/machine-gpu"
import { useKeyLabels } from "@/ui/hooks/use-key-labels"
import { lastCode } from "@/ui/hooks/use-lobby"
import { useMaintenance } from "@/ui/hooks/use-maintenance"
import { useProfile } from "@/ui/hooks/use-profile"
import { useUpdateNotice } from "@/ui/hooks/use-update-notice"
import { deleteGame, useSavedGames } from "@/ui/hooks/use-saved-games"
import { useSettings } from "@/ui/hooks/use-settings"
import { useSkins } from "@/ui/hooks/use-skins"
import { enterLandscape, useTouchScreen } from "@/ui/hooks/use-touch-screen"
import { saveWardrobe, useWardrobe } from "@/ui/hooks/use-wardrobe"
import { useWardrobeAccount } from "@/ui/hooks/use-wardrobe-account"
import { useWeaponKills } from "@/ui/hooks/use-weapon-kills"
import { Hud } from "@/ui/screens/hud"
import { LoadingScreen } from "@/ui/screens/loading-screen"
import { LobbyScreen } from "@/ui/screens/lobby-screen"
import { MaintenanceScreen } from "@/ui/screens/maintenance-screen"
import { MenuScreen } from "@/ui/screens/menu-screen"
import { ModsScreen } from "@/ui/screens/mods-screen"
import { StationScreen } from "@/ui/screens/station-screen"
import { WebglScreen } from "@/ui/screens/webgl-screen"

/** The page that renders the pictures of the wardrobe once: development alone, left out of the production bundle. */
const PicturesExport = import.meta.env.DEV ? lazy(async () => ({ default: (await import("@/ui/screens/pictures-export")).PicturesExport })) : null

export const App = ({ profile }: { profile: DiscordProfile | null }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [wallet] = useState(() => new RoyWallet())
  const [roy, setRoy] = useState<number | null>(null)
  const [maps] = useState(() => new KingdomMap())
  const [mapError, setMapError] = useState(false)
  const [lostGame, setLostGame] = useState(false)
  /** The page open on the home: the panorama is drawn behind none of the casier. */
  const [menuView, setMenuView] = useState("home")
  const [loading, setLoading] = useState(false)
  const [saves] = useState(() => new RunSaves())
  // The standing of the player, as the server keeps it: the game shows what it opens.
  const player = useProfile()
  const { game, failed, live, clearLive, wardrobe, discovery, nextDiscovery, levelUp, nextLevelUp } = useGame(canvasRef, {
    maps,
    wallet,
    saves,
    progression: { profile: runProfileOf(player.profile), classKit: classKitOf(player.profile) },
    profileKnown: !player.pending,
    reportXp: player.profile ? player.reportXp : undefined,
  })
  // The settings screen advises a quality from what the game read of the machine.
  useEffect(() => {
    if (game) tellGpu(game.gpu)
  }, [game])
  const [settings, setSettings] = useSettings()
  const keyLabel = useKeyLabels()
  const savedWardrobe = useWardrobe()
  const skins = useSkins()
  const wardrobeAccount = useWardrobeAccount()
  const crates = useCrates()
  const boosts = useBoosts()
  const quests = useQuests(player)
  // A piece the player does not own never leaves the shop, not even one kept in the saved look: what is worn is read through what is owned.
  const { worn, sale: wardrobeSale } = useWardrobeSale(wardrobe!, savedWardrobe, wardrobeAccount)
  // The portrait of the player follows the look worn: the server keeps the one their browser drew with it.
  const portrait = useMemo(() => {
    if (!profile) return undefined

    const key = JSON.stringify(worn.look)
    let at = 0

    for (let index = 0; index < key.length; index++) at = (at * 31 + key.charCodeAt(index)) >>> 0

    return `/api/portraits/${profile.id}.png?v=${at.toString(36)}`
  }, [profile, worn.look])
  const createHandsPreview = useCallback((canvas: HTMLCanvasElement) => previews.createHandsPreview(game!, canvas), [game])
  const createShowcase = useCallback((canvas: HTMLCanvasElement) => createModelShowcase(canvas, game!.modelFactory), [game])
  const state = useGameState(game)
  const bestiary = bestiaryEntries(useBestiary())
  const maintenance = useMaintenance()
  const updateNotice = useUpdateNotice()
  const [focusZombie, setFocusZombie] = useState<string>()
  // The sheet asked for is opened once: the next pause starts on its menu.
  if (focusZombie && state === GAME_STATES.PLAYING) setFocusZombie(undefined)
  const announced = bestiary.find(({ id }) => id === discovery)
  const screen = useTouchScreen()
  const bestScores = useBestScores()
  const weaponKills = useWeaponKills()
  const trophies = WEAPONS.map(({ id, name }) => ({ id, name, kills: weaponKills[id] ?? 0 }))

  const savedGames = useSavedGames()

  // The classes, the boost and the class of a run that ended: every answer is the server's.
  const {
    classOffer,
    answerClassOffer,
    forgetClassOffer,
    locker: casier,
    openDifficulties,
    deploymentWeapons,
  } = useProgression(player, { game, state, savedGames })

  const flow = useRunFlow({
    game,
    state,
    maps,
    saves,
    wallet,
    screen,
    player,
    worn,
    owned: wardrobeAccount.owned,
    skins,
    forgetClassOffer,
    setMapError,
    setLostGame,
    setLoading,
    clearLive,
  })
  const { session, lobby, error, host, join, leave, resumeGame, resume, replay, raiseDifficulty, difficulty } = flow
  // Where the player stands among the others, once the run ends.
  const standing = useRunRecords(state, live, difficulty)
  // The difficulty of a run only rises: to the next one, among those the level of the player opens.
  const above = game ? difficultyAbove(game.difficulty.id) : undefined
  const raise = above && (!openDifficulties || openDifficulties.includes(above.id)) ? above : undefined

  // A room said by the Discord bot brings its code in the address: it is joined at once.
  useRoomCode(join)

  // Chat and voice only exist between players.
  const online = lobby ? session : null
  const mouseHeld = usePointerLocked()
  const talk = useTalk({ game, online, state, settings, setSettings })

  /** The ROY of the bar: the casino moves the balance too. Read again on every return to the menu, and after a crate or a gift is paid. */
  const readRoy = useCallback(() => void wallet.refresh().then(() => setRoy(wallet.balance)), [wallet])

  useEffect(() => {
    if (state !== GAME_STATES.MENU) return

    readRoy()
  }, [readRoy, state])

  useGameSettings(game, settings, screen, state)

  const inRun = state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED || state === GAME_STATES.MODS || state === GAME_STATES.SHOP
  const arriving = inRun && !!live?.drop
  const walking = live?.drop?.stage === "landed"
  // Seen once: from the next run on it may be skipped.
  const wasArriving = useRef(false)
  useEffect(() => {
    if (wasArriving.current && !live?.drop) {
      localStorage.setItem(DROP_SEEN, "1")
    }

    wasArriving.current = !!live?.drop
  }, [live])
  useDropMusic(game, live?.drop ?? null, settings.audio, state === GAME_STATES.PAUSED)

  const { bindings } = settings.controls
  const badge = profile ? { ...profile, roy, standing: player.profile?.standing } : undefined
  // The theme of the menus alone: a run keeps its music, and the choice outlives a reload.
  const toggleMenuMusic = () =>
    setSettings({
      ...settings,
      audio: { ...settings.audio, menuMuted: !settings.audio.menuMuted },
    })
  const firstKey = (codes: readonly string[]) => (codes[0] ? keyLabel(codes[0]).toUpperCase() : "Aucune")
  const snapshot = live && hudSnapshot(live, standing)

  if (failed) return <WebglScreen />
  if (maintenance) return <MaintenanceScreen />
  // The models come with the game: until they are there, the home draws, and brings them.
  if (PicturesExport && game?.modelFactory && new URLSearchParams(window.location.search).has("pictures")) {
    return (
      <Suspense fallback={null}>
        <PicturesExport createPreview={wardrobe?.createPreview} createShowcase={createShowcase} />
      </Suspense>
    )
  }

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      {inRun && live?.nightVision && <NightVision />}
      {arriving && live.drop && (
        <DropOverlay
          drop={live.drop}
          touch={screen.touch}
          jumpKey={firstKey(bindings.jump)}
          skipKey={firstKey(bindings.interact)}
          visionKey={firstKey(bindings["toggle-night-vision"])}
          onAct={() => game!.arrival.act()}
          onSkip={() => game!.arrival.skip()}
        />
      )}
      {inRun && snapshot && (!arriving || walking) && (
        <>
          <Hud
            snapshot={snapshot}
            playerName={profile?.name}
            portrait={portrait}
            standing={player.profile?.standing}
            boost={player.profile?.boosts.running ?? null}
            boostClock={player.clock}
            boostEnd={player.refresh}
            settings={settings.hud}
            interactKey={firstKey(bindings.interact)}
            stationKey={firstKey(bindings["use-station"])}
            grenadeKey={firstKey(bindings["throw-grenade"])}
            medkitKey={firstKey(bindings["use-medkit"])}
            fps={settings.display.showFps ? live.fps : undefined}
            mapKey={firstKey(bindings["open-map"])}
            onSelectWeapon={screen.touch ? (slot) => game!.input.pressTouch(`weapon-${slot}` as BindableAction) : undefined}
          />
        </>
      )}
      {state === GAME_STATES.PLAYING && snapshot?.life?.offer && (
        <SecondChanceOffer
          key="second-chance"
          offer={snapshot.life.offer}
          buyKey={firstKey(bindings.jump)}
          declineKey={firstKey(bindings.reload)}
          onBuy={() => void game!.chances.accept()}
          onDecline={() => game!.chances.decline()}
        />
      )}
      {state === GAME_STATES.PLAYING && announced?.discovered && (
        <DiscoveryPopup
          key={announced.id}
          zombie={announced}
          keyName={screen.touch ? undefined : keyLabel("KeyI")}
          onClose={nextDiscovery}
          onOpen={() => {
            setFocusZombie(announced.id)
            nextDiscovery()
            game!.pause()
          }}
        />
      )}
      {levelUp !== undefined && (state === GAME_STATES.PLAYING || state === GAME_STATES.MENU || state === GAME_STATES.END) && (
        <LevelUpPopup key={levelUp} level={levelUp} onClose={nextLevelUp} />
      )}
      {!screen.touch && state === GAME_STATES.PLAYING && !mouseHeld && !talk.chatOpen && !snapshot?.life?.offer && <MousePrompt />}
      {screen.touch && state === GAME_STATES.PLAYING && live && (
        <TouchControls
          input={game!.input}
          arrival={arriving && !walking ? live.drop!.stage : undefined}
          interact={!!(live.pickup || live.chestInReach)}
          station={!!live.station}
          online={!!online}
        />
      )}
      {state === GAME_STATES.SHOP && live?.station && (
        <StationScreen
          station={live.station}
          credits={live.credits}
          seconds={live.run?.breakSeconds}
          multiplayer={!!lobby}
          onBuy={(order) => void game!.shop.buy(order)}
          onCall={() => game!.callWave()}
          onClose={() => game!.closeShop()}
        />
      )}
      {state === GAME_STATES.MENU && !lobby && menuView !== "locker" && <Panorama />}
      {state === GAME_STATES.MENU && game && lobby && (
        <LobbyScreen
          lobby={lobby}
          profile={badge}
          difficulty={DIFFICULTIES[squadDifficulty(lobby.players)]}
          onStart={() => session.send({ type: "start-run", seed: MAP_SEED, difficulty: squadDifficulty(lobby.players) })}
          settings={settings}
          onSettingsChange={setSettings}
          chatKey={firstKey(settings.controls.bindings["open-chat"])}
          voiceHint={talkHints(talkHintOptions(settings, firstKey)).find(({ label }) => label !== "Tchat")}
          onLeave={leave}
          menuMuted={settings.audio.menuMuted}
          onMenuMusic={toggleMenuMusic}
        />
      )}
      {state === GAME_STATES.MENU && game && !lobby && (
        <MenuScreen
          onViewChange={setMenuView}
          bestiary={bestiary}
          multiplayer={{ onHost: host, onJoin: join, previousCode: lastCode() }}
          profile={badge}
          menuMuted={settings.audio.menuMuted}
          onMenuMusic={toggleMenuMusic}
          difficulties={MENU_DIFFICULTIES}
          openDifficulties={openDifficulties}
          deploymentWeapons={deploymentWeapons}
          boosts={boosts}
          bestScores={bestScores}
          trophies={trophies}
          settings={settings}
          onSettingsChange={setSettings}
          onPlay={({ difficulty }) => session.send({ type: "start-run", seed: MAP_SEED, difficulty })}
          savedGames={savedGames}
          onResumeGame={resumeGame}
          onDeleteGame={(id) => deleteGame(id).catch(reportSaveError)}
          shop={shopProps({
            skins,
            crates,
            worn,
            sale: wardrobeSale,
            account: wardrobeAccount,
            onChange: saveWardrobe,
            game,
            createHandsPreview,
            createShowcase,
            readRoy,
            carries: carriedOn(player.profile),
          })}
          locker={lockerProps(casier, skins, createShowcase)}
          dev={devToolsProps(player, createShowcase, readRoy, flow.playDev)}
          wardrobe={wardrobeSale}
          standing={player.profile?.standing}
          quests={quests}
          savedWardrobe={worn}
          onWardrobeChange={saveWardrobe}
        />
      )}
      {state === GAME_STATES.PAUSED && (
        <RunPause
          game={game!}
          snapshot={snapshot ?? null}
          live={live ?? null}
          inSession={!!lobby}
          level={player.profile?.standing.level}
          createShowcase={createShowcase}
          trophies={trophies}
          settings={settings}
          onSettingsChange={setSettings}
          profile={badge}
          boosts={boosts}
          bestiary={bestiary}
          focusZombie={focusZombie}
          resume={resume}
          leave={leave}
          raise={raise}
          onRaiseDifficulty={raiseDifficulty}
        />
      )}
      {state === GAME_STATES.MODS && live?.run && (
        <ModsScreen
          mods={live.run.offer}
          vote={live.run.vote ?? null}
          multiplayer={!!lobby}
          onPick={(id) => {
            game!.chooseMod(id)
            game!.input.requestPointerLock()
          }}
        />
      )}
      {state === GAME_STATES.END && (
        <RunEnd
          game={game!}
          run={live?.run}
          inSession={!!lobby}
          standing={standing}
          classOffer={classOffer}
          onClassOffer={answerClassOffer}
          replay={replay}
          leave={leave}
        />
      )}
      {online && <TalkLayer talk={talk} settings={settings} playing={state === GAME_STATES.PLAYING} firstKey={firstKey} />}
      {loading && <LoadingScreen />}
      {screen.portrait && <RotateScreen onFullscreen={enterLandscape} />}
      {error && state === GAME_STATES.MENU && (
        <p className="app-seed" role="alert">
          {error}
        </p>
      )}
      {lostGame && state === GAME_STATES.MENU && (
        <p className="app-seed" role="alert">
          Cette partie n'existe plus sur le serveur, impossible de la reprendre.
        </p>
      )}
      {mapError && state === GAME_STATES.MENU && (
        <p className="app-seed" role="alert">
          Impossible de charger la carte. Réessayez.
        </p>
      )}
      {updateNotice && <UpdateBanner online={!!lobby} inGame={state !== GAME_STATES.MENU && state !== GAME_STATES.END} />}
    </>
  )
}
