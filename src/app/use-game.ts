import { useEffect, useRef, useState, type RefObject } from "react"
import { CORE_EVENTS, GAME_STATES, type GameState } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { createWardrobePreview } from "@/game/core/game-previews"
import type { DifficultyId } from "@/game/data/difficulties"
import { DEFAULT_LOOK, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import type { RoyWallet } from "@/game/net/roy-wallet"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"
import { PLAYER_EVENTS } from "@/game/entities/player/player-state"
import type { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { World } from "@/game/world/world"
import { saveZombieKill, saveZombieSeen } from "@/ui/hooks/use-bestiary"
import { createKillReport } from "@/app/kill-report"
import { progressionKey, type ClassKit, type RunProfile } from "@/app/profile-run"
import type { PlayerKill, PlayMode } from "@/shared/types/telemetry"
import { currentSettings, saveSettings } from "@/ui/hooks/use-settings"
import type { XpGain } from "@/ui/hooks/use-profile"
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
  /** Whether the profile was read, `null` included: the game waits for it, a short while at most. */
  profileKnown: boolean
  /** What the level of the player opens and the class of the next run, read when the game is created. */
  progression?: {
    profile?: RunProfile
    classKit?: ClassKit | null
  }
  /** Sends the XP of a cleared wave, the king's fall told with the last one, and answers what the server counted, and whether it counted the run; absent, nothing is sent. */
  reportXp?: (wave: number, difficulty: DifficultyId, kills: number, king?: { mode: PlayMode }) => Promise<XpGain | null>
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

/** How long the page waits for the profile before creating the game: a server that does not answer keeps nobody waiting. */
export const PROFILE_WAIT_MS = 1500

/**
 * Creates the game of the page on its canvas, and follows what it publishes.
 * The game is created once the profile is known, so that it is created with
 * what the level opens and the class of the player, and never again: a game
 * swapped under the page would leave every effect and preview of `App` on a
 * disposed one. What the profile holds is given again to the same game when
 * it changes; a run under way keeps the kit it started with.
 */
export function useGame(canvasRef: RefObject<HTMLCanvasElement | null>, { maps, wallet, saves, profileKnown, progression, reportXp }: GameParts) {
  const [game, setGame] = useState<Game | null>(null)
  const [failed, setFailed] = useState(false)
  const [live, setLive] = useState<HudUpdate | null>(null)
  const [wardrobe, setWardrobe] = useState<Wardrobe | null>(null)
  /** Variants met for the first time, still to be announced, in order. */
  const [discoveries, setDiscoveries] = useState<string[]>([])
  /** Levels passed, still to be announced, in order. */
  const [levelUps, setLevelUps] = useState<number[]>([])
  /** Read at the creation and at each report; never a dependency, since the game is created once. */
  const latest = useRef({ progression, reportXp })

  useEffect(() => {
    latest.current = { progression, reportXp }
  }, [progression, reportXp])

  const [waited, setWaited] = useState(false)
  useEffect(() => {
    if (profileKnown) return undefined

    const timer = window.setTimeout(() => setWaited(true), PROFILE_WAIT_MS)
    return () => window.clearTimeout(timer)
  }, [profileKnown])
  const ready = profileKnown || waited

  /** What the game holds of the profile: given again when it changes, never by a new game. */
  const applied = useRef<string | null>(null)
  const wanted = progressionKey(progression?.profile, progression?.classKit)
  useEffect(() => {
    if (!game || applied.current === wanted) return

    applied.current = wanted
    game.setProgression(progression?.profile, progression?.classKit ?? null)
  }, [game, wanted, progression?.profile, progression?.classKit])

  useEffect(() => {
    if (!ready) return undefined

    // Developer helpers: `?seed=ABC&overview&hour=22`.
    const params = new URLSearchParams(window.location.search)
    let created: Game
    const { profile, classKit } = latest.current.progression ?? {}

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
        profile,
        classKit: classKit ?? undefined,
      })
    } catch (error) {
      console.error("Cannot start the game", error)
      setFailed(true)
      return undefined
    }

    // Created with what the profile holds: the next change alone is given again.
    applied.current = progressionKey(profile, classKit)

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

    /** The kills gathered since the last report, sent to the telemetry; their count is returned for the XP. None of a run of the tools of development: the server hears nothing of it. */
    const sendKills = () => {
      if (saves.silent) return 0

      const kills = report.take()

      if (!kills) return 0

      void fetch("/api/telemetry/kills", json({ ...kills, mode: mode() })).catch(() => undefined)
      return Object.values(kills.kills).reduce((sum, count) => sum + count, 0)
    }

    /**
     * The XP of a cleared wave: the server alone counts it, the replays, the
     * boost and the first fall of the king. An answer that failed is not sent
     * again. Answers whether the server counted the run itself, once it was
     * told, `false` at once when there is nothing to tell.
     */
    const sendXp = (wave: number, kills: number, king?: { mode: PlayMode }): Promise<boolean> => {
      if (wave < 1 || saves.silent) return Promise.resolve(false)

      const { reportXp } = latest.current

      if (!reportXp) return Promise.resolve(false)

      return reportXp(wave, created.difficulty.id, kills, king)
        .then((gain) => {
          if (gain?.levelUps.length) {
            // There is no level-up sound yet: the discovery of the bestiary stands in for it.
            if (created.state === GAME_STATES.PLAYING) created.playInterfaceSound("discovery")
            setLevelUps((queue) => [...queue, ...gain.levelUps])
          }

          return gain?.counted === true
        })
        .catch(() => false)
    }

    /** The wave the run stands on, said once per wave: pausing again and again says nothing more. */
    let saidWave = 0
    const sendWave = () => {
      const wave = created.progression?.wave ?? 0

      if (wave < 1 || wave === saidWave || saves.silent) return

      saidWave = wave
      void fetch("/api/telemetry/waves", json({ wave, mode: mode() })).catch(() => undefined)
    }

    /** The last wave cleared, whose XP waits for the start of the next one. */
    let clearedWave = 0

    // The run is kept on the server whole, wherever it may be left.
    const keep = () => {
      if (saves.silent) return

      const save = created.squad.save()

      if (save) saves.keep(save)
      sendWave()
    }
    const unsubscribeSave = created.events.on(PROGRESSION_EVENTS.WAVE_STARTED, () => {
      if (saves.silent) return

      void wallet.refresh()
      const kills = sendKills()

      keep()

      if (clearedWave) {
        sendXp(clearedWave, kills)
        clearedWave = 0
      }
    })
    // A wave finished is the best the player ever did, said at once; its XP goes at the start of the next one. Nothing of it is kept of a run the server hears nothing of, or its wave would be paid at the start of the next run.
    const unsubscribeCleared = created.events.on(PROGRESSION_EVENTS.WAVE_CLEARED, () => {
      if (saves.silent) return

      sendWave()
      clearedWave = created.progression?.wave ?? 0
    })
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
      if (saves.silent) return

      created.flushCheckpoint()
      saves.leave(created.squad.save())
    }
    const hidden = () => {
      if (document.visibilityState === "hidden") leave()
    }
    window.addEventListener("pagehide", leave)
    document.addEventListener("visibilitychange", hidden)
    const unsubscribePlayerKills = created.events.on(CORE_EVENTS.PLAYER_KILL, (kill: PlayerKill) => {
      if (!saves.silent) report.add(kill)
    })
    const unsubscribeEnded = created.events.on("run-ended", ({ victory }: {
      victory: boolean
    }) => {
      if (saves.silent) return

      // The last wave, cleared or not: its kills are worth XP once the player reached it; the king's fall ends the run.
      const wave = clearedWave || created.progression?.wave || 0
      const kills = sendKills()
      clearedWave = 0

      // The king is told first, and the server counts the run it ends when it pays his fall: the game counts it only when the server could not.
      void sendXp(wave, kills, victory ? { mode: mode() } : undefined).then((counted) => {
        if (counted) return

        void fetch("/api/telemetry/runs", json({ wave: created.progression?.wave ?? 1, victory, mode: mode() })).catch(() => undefined)
      })
    })
    const unsubscribeKills = created.events.on(CORE_EVENTS.WEAPON_KILL, ({ weaponId }: {
      weaponId: string
    }) => {
      if (!saves.silent) saveWeaponKill(weaponId)
    })
    const unsubscribeSeen = created.events.on(CORE_EVENTS.ZOMBIE_SEEN, ({ kind, wave }: {
      kind: string
      wave: number
    }) => {
      // Nothing of a run of the tools of development reaches the bestiary of the browser either.
      if (saves.silent || !saveZombieSeen(kind, wave)) return
      // The base zombie is no variant: it is only recorded.
      if (kind === "zombie-standard") return

      created.playInterfaceSound("discovery")
      setDiscoveries((queue) => [...queue, kind])
    })
    const unsubscribeZombieKills = created.events.on(CORE_EVENTS.ZOMBIE_KILLED, ({ kind }: {
      kind: string
    }) => {
      if (!saves.silent) saveZombieKill(kind)
    })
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
  }, [canvasRef, maps, wallet, saves, ready])

  return {
    game,
    failed,
    live,
    /** Nothing of the last run is shown over the next one. */
    clearLive: () => setLive(null),
    wardrobe,
    discovery: discoveries[0],
    nextDiscovery: () => setDiscoveries((queue) => queue.slice(1)),
    /** The next level to announce, one at a time and in order. */
    levelUp: levelUps[0],
    nextLevelUp: () => setLevelUps((queue) => queue.slice(1)),
  }
}
