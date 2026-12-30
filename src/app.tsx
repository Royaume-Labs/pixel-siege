import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { bestiaryEntries } from "@/app/bestiary-view"
import { hudSnapshot, NO_RUN } from "@/app/hud-snapshot"
import { MAP_SEED, MENU_DIFFICULTIES } from "@/app/menu-data"
import { reportSaveError, RunSaves } from "@/app/run-saves"
import { TalkLayer } from "@/app/talk-layer"
import { useFullscreen } from "@/app/use-fullscreen"
import { useGame } from "@/app/use-game"
import * as previews from "@/game/core/game-previews"
import { useTalk } from "@/app/use-talk"
import { GAME_STATES } from "@/game/core/constants"
import { DIFFICULTIES, squadDifficulty } from "@/game/data/difficulties"
import { WEAPONS } from "@/game/data/weapons"
import { ownedLook } from "@/game/data/wardrobe"
import { createModelShowcase } from "@/game/render/model-showcase"
import { RoyWallet } from "@/game/net/roy-wallet"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import type { BindableAction } from "@/shared/constants/controls"
import type { SavedGame } from "@/shared/types/saved-game"
import { DiscoveryPopup } from "@/ui/components/discovery-popup"
import { DropOverlay, NightVision } from "@/ui/components/drop-overlay"
import { Panorama } from "@/ui/components/panorama"
import { RotateScreen } from "@/ui/components/rotate-screen"
import { SecondChanceOffer } from "@/ui/components/second-chance-offer"
import { talkHintOptions, talkHints } from "@/ui/components/talk-hints-keys"
import { UpdateBanner } from "@/ui/components/update-banner"
import { MousePrompt } from "@/ui/components/mouse-prompt"
import { usePointerLocked } from "@/ui/hooks/use-pointer-locked"
import { TouchControls } from "@/ui/components/touch-controls"
import { saveBestScore, useBestScores } from "@/ui/hooks/use-best-scores"
import { useBestiary } from "@/ui/hooks/use-bestiary"
import { saveChapterProgress } from "@/ui/hooks/use-chapter-progress"
import { useProgressReport } from "@/ui/hooks/use-chapter-stats"
import type { DiscordProfile } from "@/ui/hooks/use-discord-session"
import { loadDropTrack, useDropMusic } from "@/ui/hooks/use-drop-music"
import { useGameState } from "@/ui/hooks/use-game-state"
import { tellGpu } from "@/ui/hooks/machine-gpu"
import { useInterfaceSounds } from "@/ui/hooks/use-interface-sounds"
import { useKeyLabels } from "@/ui/hooks/use-key-labels"
import { lastCode, useLobby } from "@/ui/hooks/use-lobby"
import { useMaintenance } from "@/ui/hooks/use-maintenance"
import { useUpdateNotice } from "@/ui/hooks/use-update-notice"
import { deleteGame, loadGame, useSavedGames } from "@/ui/hooks/use-saved-games"
import { useSettings } from "@/ui/hooks/use-settings"
import { useSkins } from "@/ui/hooks/use-skins"
import { enterLandscape, useTouchScreen } from "@/ui/hooks/use-touch-screen"
import { saveWardrobe, useWardrobe } from "@/ui/hooks/use-wardrobe"
import { useWardrobeAccount } from "@/ui/hooks/use-wardrobe-account"
import { useWeaponKills } from "@/ui/hooks/use-weapon-kills"
import { EndScreen } from "@/ui/screens/end-screen"
import { Hud } from "@/ui/screens/hud"
import { LoadingScreen } from "@/ui/screens/loading-screen"
import { LobbyScreen } from "@/ui/screens/lobby-screen"
import { MaintenanceScreen } from "@/ui/screens/maintenance-screen"
import { MenuScreen } from "@/ui/screens/menu-screen"
import { ModsScreen } from "@/ui/screens/mods-screen"
import { PauseScreen } from "@/ui/screens/pause-screen"
import { StationScreen } from "@/ui/screens/station-screen"
import { standingLine } from "@/ui/screens/stats-wording"
import { WebglScreen } from "@/ui/screens/webgl-screen"

/** Set once an arrival has been watched: it can then be skipped. */
const DROP_SEEN = "pixel-siege:arrival-seen"

export function App({ profile }: { profile: DiscordProfile | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [wallet] = useState(() => new RoyWallet())
  const [roy, setRoy] = useState<number | null>(null)
  const [maps] = useState(() => new KingdomMap())
  const [mapError, setMapError] = useState(false)
  const [lostGame, setLostGame] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saves] = useState(() => new RunSaves())
  const { game, failed, live, clearLive, wardrobe, discovery, nextDiscovery } = useGame(canvasRef, { maps, wallet, saves })
  // The settings screen advises a quality from what the game read of the machine.
  useEffect(() => {
    if (game) tellGpu(game.gpu)
  }, [game])
  /** A run started over is not flown in again. */
  const onFoot = useRef(false)
  /** Save the next run starts from. */
  const resumed = useRef<{
    id: string
    game: SavedGame
  } | null>(null)
  const [settings, setSettings] = useSettings()
  const keyLabel = useKeyLabels()
  const savedWardrobe = useWardrobe()
  const skins = useSkins()
  const wardrobeAccount = useWardrobeAccount()
  // A piece the player does not own never leaves the shop, not even one kept in the saved look: what is worn is read through what is owned.
  const worn = useMemo(() => ({ look: ownedLook(savedWardrobe.look, wardrobeAccount.owned) }), [savedWardrobe.look, wardrobeAccount.owned])
  const createHandsPreview = useCallback((canvas: HTMLCanvasElement) => previews.createHandsPreview(game!, canvas), [game])
  const createShowcase = useCallback((canvas: HTMLCanvasElement) => createModelShowcase(canvas, game!.modelFactory), [game])
  const heroSkins = skins.account?.equipped
  const createHeroPreview = useCallback((canvas: HTMLCanvasElement) => previews.createHeroPreview(game!, canvas, heroSkins ?? {}), [game, heroSkins])
  const [difficulty, setDifficulty] = useState("normal")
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

  useEffect(() => {
    if (state === GAME_STATES.END) saves.forget()
  }, [state, saves])

  const score = live?.run?.score
  useEffect(() => {
    if (state === GAME_STATES.END && score) saveBestScore(difficulty, score)
  }, [state, score, difficulty])
  const wave = live?.run?.wave
  const victory = state === GAME_STATES.END && !!live?.run?.victory
  useEffect(() => {
    if (wave) saveChapterProgress(wave, victory)
  }, [wave, victory])
  const stats = useProgressReport(wave, victory)
  const standing = stats && wave ? standingLine(stats, wave, victory) : undefined
  const { session, lobby, error, host, join, leave, dismissError } = useLobby((message) => {
    if (message.type === "start-run") {
      // Still on the end screen of the previous run.
      if (game!.state === GAME_STATES.END) game!.returnToMenu()
      void play(message.seed, message.difficulty)
    } else if (message.type === "closed") {
      quitRun()
    }
  })

  // A room said by the Discord bot brings its code in the address: join it at once.
  const joined = useRef(false)
  useEffect(() => {
    if (joined.current) return

    joined.current = true

    const code = new URLSearchParams(window.location.search).get("code")

    if (!code || !/^[A-Z2-9]{5}$/i.test(code)) return
    // The link must not rejoin on every refresh.
    window.history.replaceState(null, "", window.location.pathname)
    void join(code.toUpperCase())
  }, [join])

  // Chat and voice only exist between players.
  const online = lobby ? session : null
  const mouseHeld = usePointerLocked()
  const talk = useTalk({ game, online, state, settings, setSettings })

  /** Back to the menu from wherever the run of a session stands. */
  function quitRun() {
    if (game!.state === GAME_STATES.MODS) game!.closeMods()
    if (game!.state === GAME_STATES.SHOP) game!.closeShop()
    if (game!.state === GAME_STATES.PLAYING) game!.pause()
    if (game!.state === GAME_STATES.PAUSED) game!.abandonRun()
    if (game!.state === GAME_STATES.END) game!.returnToMenu()
  }

  // The casino moves the balance too: read again on every return to the menu.
  useEffect(() => {
    if (state !== GAME_STATES.MENU) return

    void wallet.refresh().then(() => setRoy(wallet.balance))
  }, [wallet, state])

  useEffect(() => {
    if (game) game.input.setTouch(screen.touch)
  }, [game, screen.touch])

  // An upright screen is covered: the run waits under it.
  useEffect(() => {
    if (screen.portrait && state === GAME_STATES.PLAYING) game!.pause()
  }, [game, state, screen.portrait])

  useEffect(() => {
    game?.applySettings(settings, window.devicePixelRatio)
  }, [game, settings])

  useFullscreen(settings.display.fullscreen)
  useInterfaceSounds(game)

  // A menu over the run needs the mouse back.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED || state === GAME_STATES.MODS || state === GAME_STATES.END) {
      game!.input.exitPointerLock()
    }
  }, [game, state])

  async function play(seed: string, chosen = difficulty) {
    clearLive()
    setDifficulty(chosen)
    setMapError(false)
    setLostGame(false)
    setLoading(true)
    // Asked now: the browser only grants it right after the click.
    if (screen.touch) enterLandscape()
    game!.input.requestPointerLock()

    try {
      maps.load()
      // The soldier never wears a piece its player does not own.
      game!.setLook(worn.look, wardrobeAccount.owned)
      game!.setSkins(skins.account?.equipped ?? {})
      const save = resumed.current
      const flown = !onFoot.current && !save
      onFoot.current = false
      // Only a run taken from the plane waits for its track.
      if (flown) await loadDropTrack()
      game!.startRun(seed, {
        drop: flown ? { skippable: localStorage.getItem(DROP_SEEN) !== null } : null,
        difficulty: chosen as keyof typeof DIFFICULTIES,
        session,
      })
      resumed.current = null
      saves.start(save?.id ?? null)
      // The wave starts once the soldier and the weapon exist: a resumed run
      // must not be attacked behind the loading screen.
      await Promise.all([game!.views.characterReady, game!.views.weaponReady])
      game!.startWaves(save?.game)
    } catch (error) {
      console.error("Cannot start the run", error)
      game!.input.exitPointerLock()
      setMapError(true)
    } finally {
      setLoading(false)
    }
  }

  async function resumeGame(id: string) {
    try {
      const saved = await loadGame(id)
      // Gone from the server: said, or the list would just empty itself.
      setLostGame(!saved)

      if (!saved) return

      resumed.current = { id, game: saved }
      // An online run goes back to its room, where the others find it again.
      if (saved.code && (await join(saved.code))) return

      // The room is gone: the run goes on alone.
      dismissError()
      resumed.current = { id, game: saved }
      session.send({ type: "start-run", seed: saved.seed, difficulty: saved.difficulty })
    } catch (error) {
      reportSaveError(error)
    }
  }

  function resume() {
    if (screen.touch) enterLandscape()
    game!.resume()
    game!.input.requestPointerLock()
  }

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
  const badge = profile ? { ...profile, roy } : undefined
  // The theme of the menus alone: a run keeps its music, and the choice outlives a reload.
  const toggleMenuMusic = () =>
    setSettings({
      ...settings,
      audio: { ...settings.audio, menuMuted: !settings.audio.menuMuted },
    })
  const firstKey = (codes: readonly string[]) => (codes[0] ? keyLabel(codes[0]).toUpperCase() : "Aucune")
  const snapshot = live && hudSnapshot(live, standing)
  // The wardrobe sells and dresses the soldier with the same pieces.
  const wardrobeSale = {
    ...wardrobe!,
    account: wardrobeAccount.account,
    owned: wardrobeAccount.owned,
    onBuy: wardrobeAccount.buy,
    onRefresh: wardrobeAccount.refresh,
  }

  if (failed) return <WebglScreen />
  if (maintenance) return <MaintenanceScreen />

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
      {state === GAME_STATES.MENU && !lobby && <Panorama />}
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
          bestiary={bestiary}
          multiplayer={{ onHost: host, onJoin: join, previousCode: lastCode() }}
          profile={badge}
          menuMuted={settings.audio.menuMuted}
          onMenuMusic={toggleMenuMusic}
          difficulties={MENU_DIFFICULTIES}
          bestScores={bestScores}
          trophies={trophies}
          settings={settings}
          onSettingsChange={setSettings}
          onPlay={({ difficulty }) => session.send({ type: "start-run", seed: MAP_SEED, difficulty })}
          savedGames={savedGames}
          onResumeGame={resumeGame}
          onDeleteGame={(id) => deleteGame(id).catch(reportSaveError)}
          shop={{
            weapons: {
              account: skins.account,
              createPreview: createHandsPreview,
              onBuy: skins.buy,
              onWear: (weapon, skin) => void skins.wear(weapon, skin),
              onRefresh: skins.refresh,
            },
            character: {
              ...wardrobeSale,
              saved: worn,
              onChange: saveWardrobe,
              onBuyOutfit: wardrobeAccount.buyOutfit,
              onClaimGift: wardrobeAccount.claimGift,
              onSeeGifts: () => void wardrobeAccount.seeGifts(),
            },
            createShowcase,
          }}
          locker={{
            account: skins.account,
            createPreview: createHandsPreview,
            onWear: (weapon, skin) => void skins.wear(weapon, skin),
          }}
          wardrobe={wardrobeSale}
          hero={{ createPreview: createHeroPreview }}
          savedWardrobe={worn}
          onWardrobeChange={saveWardrobe}
        />
      )}
      {state === GAME_STATES.PAUSED && (
        <PauseScreen
          bestiary={bestiary}
          focusZombie={focusZombie}
          // Empty weapon slots are not listed.
          weapons={snapshot?.weapons.items.filter((item) => !!item) ?? []}
          run={snapshot?.run}
          mods={live?.run?.mods ?? []}
          trophies={trophies}
          settings={settings}
          onSettingsChange={setSettings}
          profile={badge}
          onResume={resume}
          multiplayer={!!lobby}
          onQuit={() => {
            game!.flushCheckpoint()
            game!.abandonRun()
            if (lobby) leave()
          }}
          onAbandon={() => {
            game!.abandonRun()
            // After the save in flight, which would bring the game back.
            saves.forget()
          }}
          onChangeView={() => {
            game!.toggleView()
            resume()
          }}
          onRestart={() => {
            const seed = live!.run!.seed
            onFoot.current = true
            game!.abandonRun()
            // The confirmation said the run is lost: its save goes with it, after the save in flight.
            saves.forget()
            session.send({ type: "start-run", seed, difficulty })
          }}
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
        <EndScreen
          standing={standing}
          result={{ ...(live?.run ?? { ...NO_RUN, victory: false }), ownKills: lobby ? live?.run?.ownKills : undefined, time: game!.time }}
          onReplay={() => {
            game!.returnToMenu()
            // A session goes back to its lobby, where the host restarts.
            if (!lobby) {
              onFoot.current = true
              session.send({ type: "start-run", seed: MAP_SEED, difficulty })
            }
          }}
          onMenu={() => {
            game!.returnToMenu()
            if (lobby) leave()
          }}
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
