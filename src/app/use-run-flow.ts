import { useEffect, useRef, useState } from "react"
import { MAP_SEED } from "@/app/menu-data"
import { reportSaveError, type RunSaves } from "@/app/run-saves"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { SessionMessage } from "@/game/net/session"
import { DIFFICULTIES } from "@/game/data/difficulties"
import type { RoyWallet } from "@/game/net/roy-wallet"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { SavedGame } from "@/shared/types/saved-game"
import { loadDropTrack } from "@/ui/hooks/use-drop-music"
import { useLobby } from "@/ui/hooks/use-lobby"
import { loadGame } from "@/ui/hooks/use-saved-games"
import type { useSkins } from "@/ui/hooks/use-skins"
import type { Look } from "@/ui/hooks/use-wardrobe"
import type { WardrobeOwnership } from "@/ui/hooks/use-wardrobe-account"
import type { useProfile } from "@/ui/hooks/use-profile"
import { enterLandscape, type useTouchScreen } from "@/ui/hooks/use-touch-screen"

/** Set once an arrival has been watched: it can then be skipped. */
export const DROP_SEEN = "pixel-siege:arrival-seen"

/** What the page lends to the ways into and out of a run. */
export interface RunFlowParts {
  game: Game | null
  state: GameState
  maps: { load(): void }
  saves: RunSaves
  /** The wallet of the page: a run of the tools of development shuts it until that run is over. */
  wallet: RoyWallet
  screen: ReturnType<typeof useTouchScreen>
  player: ReturnType<typeof useProfile>
  /** The look worn and the pieces owned: the soldier never wears a piece its player does not own. */
  worn: { look: Look }
  owned: WardrobeOwnership["owned"]
  skins: ReturnType<typeof useSkins>
  forgetClassOffer: () => void
  setMapError: (failed: boolean) => void
  setLostGame: (lost: boolean) => void
  setLoading: (loading: boolean) => void
  clearLive: () => void
}

/**
 * The session and the ways into and out of a run: alone until the player
 * hosts or joins a room; a run started from the plane or on foot, resumed from
 * its save, played again, left; and its save, forgotten once the run ends,
 * given up when the server already holds one.
 */
export const useRunFlow = ({
  game,
  state,
  maps,
  saves,
  wallet,
  screen,
  player,
  worn,
  owned,
  skins,
  forgetClassOffer,
  setMapError,
  setLostGame,
  setLoading,
  clearLive,
}: RunFlowParts) => {
  /** A run started over is not flown in again. */
  const onFoot = useRef(false)
  /** Save the next run starts from. */
  const resumed = useRef<{
    id: string
    game: SavedGame
  } | null>(null)
  /** The difficulty of the run under way. */
  const [difficulty, setDifficulty] = useState("normal")
  useEffect(() => {
    if (state === GAME_STATES.END) saves.forget()
    // However a run of the tools of development ends, by its end or left, its wallet opens again.
    if (state === GAME_STATES.END || state === GAME_STATES.MENU) wallet.open()
  }, [state, saves, wallet])

  // One save per player: a run the server refuses to keep gives way to it, and the home offers to resume that one.
  useEffect(() => {
    saves.whenHeld(() => {
      game?.pause()
      game?.abandonRun()
    })
    return () => {
      saves.whenHeld(null)
    }
  }, [saves, game])

  /** A session message, taken up once the ways of a run exist: wired below, after them. */
  const onSessionMessage = useRef<(message: SessionMessage) => void>(() => {})

  // A run starts through the session, alone or in a room; a room that closes leaves its run.
  const { session, lobby, error, host, join, leave, dismissError } = useLobby((message) => onSessionMessage.current(message))

  const play = async (seed: string, chosen = difficulty, untracked = false) => {
    clearLive()
    setDifficulty(chosen)
    setMapError(false)
    setLostGame(false)
    setLoading(true)
    forgetClassOffer()
    if (player.failed) void player.refresh()
    // Asked now: the browser only grants it right after the click.
    if (screen.touch) enterLandscape()
    game!.input.requestPointerLock()

    try {
      maps.load()
      // The soldier never wears a piece its player does not own.
      game!.setLook(worn.look, owned)
      game!.setSkins(skins.account?.equipped ?? {})
      game!.setFinish(player.profile?.finishes.worn ?? null)
      const save = resumed.current
      const flown = !onFoot.current && !save
      onFoot.current = false
      // Only a run taken from the plane waits for its track.
      if (flown) await loadDropTrack()
      // A run of the tools of development writes no save and tells the server nothing: said before it starts, for its first state is kept as any run's.
      if (untracked) saves.untracked()
      game!.startRun(seed, {
        drop: flown ? { skippable: localStorage.getItem(DROP_SEEN) !== null } : null,
        difficulty: chosen as keyof typeof DIFFICULTIES,
        session,
      })
      resumed.current = null
      if (!untracked) saves.start(save?.id ?? null)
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

  /**
   * A run for the tools of development: on foot, with no save written, the
   * class of the profile carrying `weapon` with `attachments` in its main
   * slot for this run alone; the class comes back at once. Nothing in it is
   * bought or earned, a station no more than the second chance or the loot
   * of a wave: the wallet of the player stays shut until the run is over.
   */
  const playDev = async ({ weapon, attachments }: { weapon: string; attachments: AttachmentLoadout }) => {
    const own = game!.classKit

    if (!own) return

    wallet.close()

    game!.setProgression(undefined, {
      ...own,
      main: { ...own.main, id: weapon, attachments },
    })
    onFoot.current = true
    try {
      await play(MAP_SEED, difficulty, true)
    } finally {
      game!.setProgression(undefined, own)
      // A run that did not start shut the wallet for nobody.
      if (game!.state === GAME_STATES.MENU) wallet.open()
    }
  }

  const resumeGame = async (id: string) => {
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

  /** Back to the menu from wherever the run of a session stands. */
  const quitRun = () => {
    if (game!.state === GAME_STATES.MODS) game!.closeMods()
    if (game!.state === GAME_STATES.SHOP) game!.closeShop()
    if (game!.state === GAME_STATES.PLAYING) game!.pause()
    if (game!.state === GAME_STATES.PAUSED) game!.abandonRun()
    if (game!.state === GAME_STATES.END) game!.returnToMenu()
  }

  const resume = () => {
    if (screen.touch) enterLandscape()
    game!.resume()
    game!.input.requestPointerLock()
  }

  /** A run ended, played again: on foot and alone. A session goes back to its lobby, where the host restarts. */
  const replay = (inSession: boolean, seed: string) => {
    game!.returnToMenu()

    if (!inSession) {
      onFoot.current = true
      session.send({ type: "start-run", seed, difficulty })
    }
  }

  /** Raises the difficulty of the run one step: from there the run keeps it, in its save and in what it reports. */
  const raiseDifficulty = () => {
    const above = game!.raiseDifficulty()

    if (above) setDifficulty(above.id)
  }

  useEffect(() => {
    onSessionMessage.current = (message) => {
      if (message.type === "start-run") {
        // Still on the end screen of the previous run.
        if (game!.state === GAME_STATES.END) game!.returnToMenu()
        void play(message.seed, message.difficulty)
      } else if (message.type === "closed") {
        quitRun()
      }
    }
  })

  return { session, lobby, error, host, join, leave, difficulty, play, playDev, resumeGame, quitRun, resume, replay, raiseDifficulty }
}
