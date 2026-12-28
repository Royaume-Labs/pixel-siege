import { useEffect, useState, type RefObject } from "react"
import { CORE_EVENTS, GAME_STATES, type GameState } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { createWardrobePreview } from "@/game/core/game-previews"
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import type { RoyWallet } from "@/game/net/roy-wallet"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"
import { PLAYER_EVENTS } from "@/game/entities/player/player-state"
import type { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { World } from "@/game/world/world"
import { saveZombieKill, saveZombieSeen } from "@/ui/hooks/use-bestiary"
import { createKillReport } from "@/app/kill-report"
import type { PlayerKill, PlayMode } from "@/shared/types/telemetry"
import { currentSettings, saveSettings } from "@/ui/hooks/use-settings"
import { saveWeaponKill } from "@/ui/hooks/use-weapon-kills"
import type { HudUpdate } from "@/ui/screens/hud-types"
import type { Wardrobe } from "@/ui/screens/wardrobe-screen"
import { MAP_SEED } from "@/app/menu-data"
import type { RunSaves } from "@/app/run-saves"

declare global {
  interface Window {
    /** Dev-only handle of the running game. */
    __pixelSiegeGame?: Game
  }
}

/** What the page keeps and lends to the game. */
export interface GameParts {
  maps: KingdomMap
  wallet: RoyWallet
  saves: RunSaves
}

function toggleMute() {
  const settings = currentSettings()
  const { audio } = settings
  saveSettings({
    ...settings,
    audio: { ...audio, muted: !audio.muted },
  })
}

const VIEW_KEY = "pixel-siege:view"
/** Milliseconds between two saves of a run under way: what a tab closed for good loses at most. */
const SAVE_EVERY = 20_000

/** The view the player last played in: the eyes, or behind the shoulder. */
function savedView(): "first-person" | "third-person" {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "first-person" ? "first-person" : "third-person"
  } catch {
    return "third-person"
  }
}

function saveView(view: string) {
  try {
    window.localStorage.setItem(VIEW_KEY, view)
  } catch {
    // Storage refused: the view lasts the visit.
  }
}

/** Creates the game of the page on its canvas, and follows what it publishes. */
export function useGame(canvasRef: RefObject<HTMLCanvasElement | null>, { maps, wallet, saves }: GameParts) {
  const [game, setGame] = useState<Game | null>(null)
  const [failed, setFailed] = useState(false)
  const [live, setLive] = useState<HudUpdate | null>(null)
  const [wardrobe, setWardrobe] = useState<Wardrobe | null>(null)
  /** Variants met for the first time, still to be announced, in order. */
  const [discoveries, setDiscoveries] = useState<string[]>([])

  useEffect(() => {
    // Developer helpers: `?seed=ABC&overview&hour=22`.
    const params = new URLSearchParams(window.location.search)
    let created: Game

    try {
      created = new Game({
        canvas: canvasRef.current!,
        width: window.innerWidth,
        height: window.innerHeight,
        seed: params.get("seed") || MAP_SEED,
        world: new World({ generator: maps }),
        wallet,
        overview: params.has("overview"),
        hour: params.has("hour") ? Number(params.get("hour")) : undefined,
      })
    } catch (error) {
      console.error("Cannot start the game", error)
      setFailed(true)
      return undefined
    }

    const unsubscribe = created.events.on(CORE_EVENTS.HUD_UPDATED, setLive)
    // First or third person: kept from one visit to the next, and followed when a run is taken up again.
    created.viewMode = savedView()
    const unsubscribeView = created.events.on(PLAYER_EVENTS.VIEW_CHANGED, ({ view }: { view: string }) => saveView(view))
    // The zombies this player killed, said to the server wave by wave.
    const report = createKillReport()
    /** Alone, or in a squad: the server keeps the statistics of the two apart. */
    const mode = (): PlayMode => (created.link ? "multiplayer" : "solo")
    const json = (body: object) => ({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    const sendKills = () => {
      const kills = report.take()

      if (!kills) return

      void fetch("/api/telemetry/kills", json({ ...kills, mode: mode() })).catch(() => undefined)
    }

    /** The wave the run stands on, said once per wave: pausing again and again says nothing more. */
    let saidWave = 0
    const sendWave = () => {
      const wave = created.progression?.wave ?? 0

      if (wave < 1 || wave === saidWave) return

      saidWave = wave
      void fetch("/api/telemetry/waves", json({ wave, mode: mode() })).catch(() => undefined)
    }

    // The run is kept on the server whole, wherever it may be left.
    const keep = () => {
      const save = created.squad.save()

      if (save) saves.keep(save)
      sendWave()
    }
    const unsubscribeSave = created.events.on(PROGRESSION_EVENTS.WAVE_STARTED, () => {
      void wallet.refresh()
      sendKills()
      keep()
    })
    // A wave finished is the best the player ever did, said at once.
    const unsubscribeCleared = created.events.on(PROGRESSION_EVENTS.WAVE_CLEARED, sendWave)
    // A run is kept whole where it may be left from, and once a menu closed on what it decided.
    const unsubscribeWhere = created.events.on(CORE_EVENTS.GAME_STATE_CHANGED, ({ state, previousState }: {
      state: GameState
      previousState: GameState
    }) => {
      const left = state === GAME_STATES.PAUSED || state === GAME_STATES.MODS || state === GAME_STATES.MENU
      const settled = state === GAME_STATES.PLAYING && previousState !== GAME_STATES.PAUSED

      if (left || settled) keep()
    })
    // A wave is long: what a tab closed for good may lose is kept short.
    const ticking = window.setInterval(() => {
      if (created.state === GAME_STATES.PLAYING) keep()
    }, SAVE_EVERY)
    // Leaving the page: the last state of the run goes first, on its own.
    const leave = () => {
      created.flushCheckpoint()
      saves.leave(created.squad.save())
    }
    const hidden = () => {
      if (document.visibilityState === "hidden") leave()
    }
    window.addEventListener("pagehide", leave)
    document.addEventListener("visibilitychange", hidden)
    const unsubscribePlayerKills = created.events.on(CORE_EVENTS.PLAYER_KILL, (kill: PlayerKill) => report.add(kill))
    const unsubscribeEnded = created.events.on("run-ended", ({ victory }: {
      victory: boolean
    }) => {
      sendKills()

      void fetch("/api/telemetry/runs", json({ wave: created.progression?.wave ?? 1, victory, mode: mode() })).catch(() => undefined)
    })
    const unsubscribeKills = created.events.on(CORE_EVENTS.WEAPON_KILL, ({ weaponId }: { weaponId: string }) => saveWeaponKill(weaponId))
    const unsubscribeSeen = created.events.on(CORE_EVENTS.ZOMBIE_SEEN, ({ kind, wave }: {
      kind: string
      wave: number
    }) => {
      if (!saveZombieSeen(kind, wave)) return
      // The base zombie is no variant: it is only recorded.
      if (kind === "zombie-standard") return

      created.playInterfaceSound("discovery")
      setDiscoveries((queue) => [...queue, kind])
    })
    const unsubscribeZombieKills = created.events.on(CORE_EVENTS.ZOMBIE_KILLED, ({ kind }: { kind: string }) => saveZombieKill(kind))
    const handleResize = () => created.resize(window.innerWidth, window.innerHeight)
    window.addEventListener("resize", handleResize)
    const unsubscribeMute = created.events.on(CORE_EVENTS.MUTE_TOGGLED, toggleMute)
    created.start()

    if (params.has("overview")) {
      maps.load()
      created.startRun()
    }

    setGame(created)
    setWardrobe({
      slots: WARDROBE_SLOTS,
      collections: WARDROBE_COLLECTIONS,
      defaults: DEFAULT_LOOK,
      createPreview: (canvas) => createWardrobePreview(created, canvas),
    })

    if (import.meta.env.DEV) {
      // The production build drops the branch.
      window.__pixelSiegeGame = created
    }

    return () => {
      window.clearInterval(ticking)
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("pagehide", leave)
      document.removeEventListener("visibilitychange", hidden)
      unsubscribe()
      unsubscribeView()
      unsubscribePlayerKills()
      unsubscribeEnded()
      unsubscribeKills()
      unsubscribeSeen()
      unsubscribeZombieKills()
      unsubscribeSave()
      unsubscribeCleared()
      unsubscribeWhere()
      unsubscribeMute()

      if (import.meta.env.DEV && window.__pixelSiegeGame === created) {
        delete window.__pixelSiegeGame
      }

      created.dispose()
    }
  }, [canvasRef, maps, wallet, saves])

  return {
    game,
    failed,
    live,
    /** Nothing of the last run is shown over the next one. */
    clearLive: () => setLive(null),
    wardrobe,
    discovery: discoveries[0],
    nextDiscovery: () => setDiscoveries((queue) => queue.slice(1)),
  }
}
