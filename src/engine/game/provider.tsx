import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { GAME_STATES } from "@/game/core/constants"
import { ownedLook } from "@/game/data/wardrobe"
import { RoyWallet } from "@/game/net/roy-wallet"
import { mapForMode, DEFAULT_MODE } from "@/game/world/maps"
import type { EnginePort } from "@/engine/port"
import { EngineProvider } from "@/engine/engine-provider"
import { useServer } from "@/engine/server/context"
import { adoptSavedClass } from "@/engine/game/adopt-class"
import { useArrival } from "@/engine/game/arrival"
import { GameContext, type GameContextValue } from "@/engine/game/context"
import { useGameInstance } from "@/engine/game/instance"
import { tellGpu } from "@/engine/game/machine-gpu"
import { gamePort } from "@/engine/game/port"
import { classKitOf, runProfileOf } from "@/engine/game/profile-run"
import { useRunRecords } from "@/engine/game/records"
import { useRunFlow } from "@/engine/game/run-flow"
import { RunSaves, reportSaveError } from "@/engine/game/saves"
import { deleteGame } from "@/engine/server/saved-games"
import { MAP_SEED } from "@/engine/game/seed"
import { isPlayed, saveGivenWay, startRefusal, type StartRefusal } from "@/engine/game/start"
import { useGameSettings, usePauseWhenHidden } from "@/engine/game/settings"
import { useGameState } from "@/engine/game/use-game-state"
import { useSettings } from "@/engine/game/use-settings"
import { usePauseFlow } from "@/engine/game/pause-flow"
import { useRoomCode } from "@/engine/game/use-room-code"
import { useTouchScreen } from "@/engine/game/use-touch-screen"

/**
 * The game of the page: created once its profile is known, on the canvas the
 * stage mounts, and given to the interface through the port. Reads what a run
 * needs from the server as the page read it once. Exports its component
 * alone, so that a hot update re-renders it in place and the game lives on.
 */
export const GameProvider = ({ children }: { children: ReactNode }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { profile: player, maintenance, session, skins, savedWardrobe, wardrobe, savedGames, balance, crates } = useServer()
  const [map] = useState(() => mapForMode(DEFAULT_MODE))
  const [wallet] = useState(() => new RoyWallet())
  const [saves] = useState(() => new RunSaves())

  const { game, failed, live, clearLive, discovery, nextDiscovery, levelUp, nextLevelUp } = useGameInstance(canvas, {
    map,
    wallet,
    saves,
    profileKnown: !player.pending,
    progression: { profile: runProfileOf(player.profile), classKit: classKitOf(player.profile) },
    reportXp: player.profile ? player.reportXp : undefined,
  })
  const state = useGameState(game)
  const screen = useTouchScreen()
  const flow = useRunFlow({
    game,
    state,
    map,
    saves,
    wallet,
    screen,
    player,
    // What is worn is read through what is owned: the soldier never wears a piece its player does not own.
    worn: useMemo(() => ({ look: ownedLook(savedWardrobe.look, wardrobe.owned) }), [savedWardrobe.look, wardrobe.owned]),
    owned: wardrobe.owned,
    skins,
    clearLive,
  })
  const [settings] = useSettings()
  useGameSettings(game, settings, screen, state)
  usePauseWhenHidden(game)
  const standing = useRunRecords(state, live, flow.difficulty)
  useRoomCode(flow.join)
  // The game asks the interface for its pause, and freezes and unfreezes the run under it.
  const pause = usePauseFlow({ game, state, flow })
  useArrival(game, live, state, settings.audio)
  const [refusal, setRefusal] = useState<{
    id: number
    kind: StartRefusal
  } | null>(null)

  // The settings screen advises a quality from what the game read of the machine.
  useEffect(() => {
    if (game) tellGpu(game.gpu)
  }, [game])

  const { profile, adoptClass, failed: unread, refresh } = player
  // A player of before: the kit of their last saved game becomes their first class, once.
  useEffect(() => {
    void adoptSavedClass(profile, savedGames, adoptClass)
  }, [profile, savedGames, adoptClass])
  // A profile that could not be read is read again on a return to the menu.
  useEffect(() => {
    if (state === GAME_STATES.MENU && unread) void refresh()
  }, [state, unread, refresh])

  // A run may have moved the ROY of the player: the balance is read again on a return to the menu.
  const was = useRef(state)
  const readBalance = balance.refresh
  useEffect(() => {
    if (state === GAME_STATES.MENU && was.current !== GAME_STATES.MENU) void readBalance()
    was.current = state
  }, [state, readBalance])

  const startRun = (difficulty: string, mode: string) => {
    // The game holds the kingdom alone: the other modes are the interface's own, and start nothing here.
    if (!isPlayed(mode)) return

    const why = startRefusal(maintenance, session)

    // Said by the interface; nothing starts.
    if (why) {
      setRefusal((last) => ({ id: (last?.id ?? 0) + 1, kind: why }))
      return
    }

    // A run left waiting gives way to the one asked for.
    if (game && game.state !== GAME_STATES.MENU) flow.quitRun()
    // A save held gives way too: the player confirmed losing it.
    const givenWay = saveGivenWay(game?.state ?? null, savedGames)
    if (givenWay) void deleteGame(givenWay.id).catch(reportSaveError)
    void flow.play(MAP_SEED, difficulty)
  }

  const resumeRun = (id: string) => {
    // A run waiting where it was paused goes on; any other is taken from its save.
    if (game?.state === GAME_STATES.PAUSED) {
      flow.resume()
      return
    }

    void flow.resumeGame(id)
  }

  // The port is made once: its methods read the game, what it publishes and the ways of the run at each call.
  const abandonRun = flow.quitRun
  const startedAt = flow.startedAt
  const startingWave = flow.startingWave
  const parts = useRef({ game, live, startedAt, startingWave, startRun, resumeRun, abandonRun, crates, pause })
  useEffect(() => {
    parts.current = { game, live, startedAt, startingWave, startRun, resumeRun, abandonRun, crates, pause }
  })
  const port = useMemo<EnginePort>(() => gamePort(() => parts.current), [])

  const value = useMemo<GameContextValue>(() => ({
    canvas,
    game,
    state,
    live,
    loading: flow.loading,
    failed,
    mapError: flow.mapError,
    lostGame: flow.lostGame,
    lobbyError: flow.error,
    refusal,
    standing,
    settings,
    flow,
    discovery,
    nextDiscovery,
    levelUp,
    nextLevelUp,
    heldSave: flow.heldSave,
    acknowledgeHeld: flow.acknowledgeHeld,
  }), [game, state, live, failed, flow, refusal, standing, settings, discovery, nextDiscovery, levelUp, nextLevelUp])

  return (
    <EngineProvider port={port}>
      <GameContext.Provider value={value}>{children}</GameContext.Provider>
    </EngineProvider>
  )
}
