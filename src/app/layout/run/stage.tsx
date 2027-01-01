import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { HudPlayerCard, HudSnapshot, HudZone } from "@/types/hud"
import { useGame } from "@/engine/game/context"
import { hudSnapshot } from "@/engine/game/hud-snapshot"
import { keyNameOf } from "@/engine/game/settings-bridge"
import { usePlayer } from "@/app/providers/player-provider"
import { useRunNotices } from "@/app/layout/run/notices"
import { usePauseMenu } from "@/app/layout/run/pause"
import { ScreenLoading } from "@/app/router/screen-host"
import { HUD_CROSSHAIRS, Hud } from "@/components/game/hud/hud"
import { useToast } from "@/components/ui/toast-provider"
import { BOOSTS } from "@/data/boosts"
import { hudHiddenZones } from "@/data/hud"
import { choiceOf, flagOf } from "@/data/settings"
import { PauseMenu } from "@/features/pause/menu"
import { HudPresetDialog } from "@/features/hud/preset-dialog"
import { pushOverlay, popOverlay } from "@/hooks/use-escape"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

/** The states a run lives in, from its start to its end. */
const IN_RUN: readonly GameState[] = [GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP, GAME_STATES.END]

/** Above the shell and its bar, under what the interface says and asks. */
const ON_STAGE = "z-[calc(var(--z-toast)-1)]"
/** Behind the shell: the menus draw their own scene over the game. */
const BACKSTAGE = "-z-10 pointer-events-none"

/** Milliseconds between two reads of what is left of a boost. */
const BOOST_TICK = 1000

const subscribeMouse = (notify: () => void) => {
  document.addEventListener("pointerlockchange", notify)
  return () => document.removeEventListener("pointerlockchange", notify)
}
const mouseHeld = () => document.pointerLockElement !== null

/** What is left of the boost that runs, read again each second while one does. */
const useBoost = (running: { id: keyof typeof BOOSTS; endsAt: number } | null, clock: () => number) => {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!running) return undefined

    const tick = () => setSeconds(Math.max(0, Math.ceil((running.endsAt - clock()) / BOOST_TICK)))
    tick()
    const timer = window.setInterval(tick, BOOST_TICK)

    return () => window.clearInterval(timer)
  }, [running, clock])

  return running ? { multiplier: BOOSTS[running.id].multiplier, seconds } : null
}

/**
 * The game's canvas under everything, and the run over everything: the HUD
 * over the scene, the pause over the frozen scene. Out of a run the shell
 * covers the canvas; the run takes the window back.
 */
export const RunStage = () => {
  const { canvas, game, state, live, loading, settings, standing, flow } = useGame()
  const { run, profile, abandonRun, settings: catalogue, hudLayout, hudChosen, clock, chooseHud } = usePlayer()
  const { toast } = useToast()
  useRunNotices()

  const mouse = useSyncExternalStore(subscribeMouse, mouseHeld, () => true)
  const { pause, setPause, left } = usePauseMenu({ game, state, run, flow })
  /** The disposition of the HUD is asked once, to a player who never chose one. */
  const [asking, setAsking] = useState(!hudChosen)

  const onStage = IN_RUN.includes(state) && !(state === GAME_STATES.PAUSED && left === pause.count)

  // The shell yields Escape to the run: the game pauses on it, the pause closes on it.
  useEffect(() => {
    if (!onStage) return undefined
    const overlay = Symbol("run")
    pushOverlay(overlay)
    return () => popOverlay(overlay)
  }, [onStage])

  const lastRun = useRef(run)
  useEffect(() => {
    // The interface dropped its run: the game's gives way.
    const dropped = lastRun.current !== null && run === null
    lastRun.current = run
    if (dropped && IN_RUN.includes(state)) flow.quitRun()
  }, [run, state, flow])

  // The stations and the vote have no screen yet: the run waits there, and Escape leaves it as the pause would.
  useEffect(() => {
    if (state !== GAME_STATES.MODS && state !== GAME_STATES.SHOP) return undefined
    const leave = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.defaultPrevented) return
      event.preventDefault()
      flow.quitRun()
    }
    document.addEventListener("keydown", leave)
    return () => document.removeEventListener("keydown", leave)
  }, [state, flow])

  // The summary of a run has no screen yet: its result is said, and the way home is taken at once.
  useEffect(() => {
    if (state !== GAME_STATES.END) return
    const { victory, wave, waveCount, score } = live?.run ?? { victory: false, wave: 0, waveCount: 0, score: 0 }

    toast({
      kicker: victory ? "Victoire" : "Défaite",
      title: victory ? "Le royaume est libre" : "La position est tombée",
      detail: `Vague ${formatNumber(wave)} / ${formatNumber(waveCount)} · ${formatNumber(score)} points`,
      tone: victory ? "roy" : "danger",
      icon: victory ? "crown" : "skull",
    })
    flow.quitRun()
    abandonRun()
  }, [state])

  const { bindings } = settings.controls
  const preset = choiceOf(catalogue, "hud.preset")
  const disposition = choiceOf(catalogue, "keys.layout")
  const showFps = settings.display.showFps
  const boost = useBoost(profile.boosts.running, clock)
  const snapshot = useMemo<HudSnapshot | null>(
    () =>
      live
        ? {
            ...hudSnapshot(live, {
              standing,
              // The keys as the disposition of the settings prints them.
              keys: {
                interact: keyNameOf(bindings.interact[0] ?? "", disposition),
                station: keyNameOf(bindings["use-station"][0] ?? "", disposition),
                jump: keyNameOf(bindings.jump[0] ?? "", disposition),
              },
              mouse: mouse ? "held" : "free",
              fps: showFps || preset === "full" ? live.fps : undefined,
            }),
            // The complete disposition keeps the list of the players up, key or no key.
            playersShown: live.playersShown || preset === "full",
            boost,
          }
        : null,
    [live, standing, bindings, disposition, mouse, showFps, preset, boost],
  )
  const card = useMemo<HudPlayerCard>(() => ({ name: profile.name, level: profile.standing.level, into: profile.standing.into }), [profile])

  const crosshair = choiceOf(catalogue, "a11y.crosshairColor")
  const compass = flagOf(catalogue, "ui.compass")
  const hidden = useMemo<readonly HudZone[]>(() => (compass ? hudHiddenZones(preset) : [...hudHiddenZones(preset), "compass"]), [preset, compass])

  return (
    <>
      <div aria-hidden="true" className={cn("fixed inset-0 bg-void", onStage ? ON_STAGE : BACKSTAGE)}>
        <canvas ref={canvas} className="block size-full" />
      </div>
      {onStage ? (
        <div className={cn("pointer-events-none fixed inset-0", ON_STAGE)}>
          {snapshot ? (
            <Hud
              snapshot={snapshot}
              card={card}
              crosshairColour={crosshair === "none" ? "transparent" : (HUD_CROSSHAIRS[crosshair] ?? HUD_CROSSHAIRS.white)}
              hidden={hidden}
              layout={hudLayout}
            />
          ) : null}
          {loading ? (
            <div className="absolute inset-0 flex flex-col bg-void/80">
              <ScreenLoading />
            </div>
          ) : null}
        </div>
      ) : null}
      <PauseMenu open={pause.open} onClose={() => setPause((last) => ({ ...last, open: false }))} />
      <HudPresetDialog
        open={asking && !onStage}
        onClose={() => {
          // Dismissed is answered too: the disposition of the settings stays, and the question is not asked again.
          chooseHud(preset)
          setAsking(false)
        }}
      />
    </>
  )
}
