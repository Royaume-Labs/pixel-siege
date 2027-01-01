import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { HudPlayerCard, HudSnapshot, HudZone } from "@/types/hud"
import { useGame } from "@/engine/game/context"
import { hudSnapshot } from "@/engine/game/hud-snapshot"
import { keyNameOf } from "@/engine/game/settings-bridge"
import { useEngine } from "@/engine/port"
import { usePlayer } from "@/app/providers/player-provider"
import { usePause } from "@/app/providers/pause-provider"
import { useRunNotices } from "@/app/layout/run/notices"
import { ScreenLoading } from "@/app/router/screen-host"
import { HUD_CROSSHAIRS, Hud } from "@/components/game/hud/hud"
import { useToast } from "@/components/ui/toast-provider"
import { BOOSTS } from "@/data/boosts"
import { hudHiddenZones } from "@/data/hud"
import { choiceOf, flagOf } from "@/data/settings"
import { DeathScreen } from "@/features/death/screen"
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
 * over the scene, the pause of the interface over the frozen scene, the
 * death screen over the fall. Out of a run the shell covers the canvas; the
 * run takes the window back.
 */
export const RunStage = () => {
  const { canvas, state, live, loading, settings, standing, flow } = useGame()
  const engine = useEngine()
  const pause = usePause()
  const { profile, abandonRun, settings: catalogue, hudLayout, hudChosen, clock, chooseHud, placeHud } = usePlayer()
  const { toast } = useToast()
  useRunNotices()

  const mouse = useSyncExternalStore(subscribeMouse, mouseHeld, () => true)
  /** The disposition of the HUD is asked once, to a player who never chose one. */
  const [asking, setAsking] = useState(!hudChosen)
  const { open: paused, show } = pause

  // The game asks for the pause as it pauses itself; the run freezes under the pause and goes on when it closes, the mouse asked back.
  const { onPauseRequested, setPaused } = engine
  useEffect(() => (onPauseRequested ? onPauseRequested(show) : undefined), [onPauseRequested, show])
  useEffect(() => {
    setPaused?.(paused)
  }, [paused, setPaused])

  const onStage = IN_RUN.includes(state)

  // The shell yields Escape to the run; the pause stands on the stack by itself, its host walking the key back.
  useEffect(() => {
    if (!onStage || paused) return undefined
    const overlay = Symbol("run")
    pushOverlay(overlay)
    return () => popOverlay(overlay)
  }, [onStage, paused])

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
  const plates = flagOf(catalogue, "hud.plates")
  const hidden = useMemo<readonly HudZone[]>(() => {
    // The disposition hides its blocks, but the counter of frames stands when its setting asks for it.
    const zones = hudHiddenZones(preset).filter((zone) => zone !== "fps" || !showFps)

    return compass ? zones : [...zones, "compass"]
  }, [preset, compass, showFps])

  // The second chance of a player down: the game's offer, paid or given up through its own ways.
  const offer = live?.life.offer ?? null
  const secondChance = engine.secondChance
  const wave = live?.run?.wave ?? 1

  return (
    <>
      <div aria-hidden="true" className={cn("fixed inset-0 bg-void", onStage ? ON_STAGE : BACKSTAGE)}>
        <canvas ref={canvas} className="block size-full" />
      </div>
      {onStage ? (
        // Under the pause's HUD page the container keeps the pointer off the shell behind the scene: only the blocks and the dock answer.
        <div className={cn("pointer-events-none fixed inset-0", ON_STAGE, pause.page === "hud" && paused && "pointer-events-auto")}>
          {snapshot ? (
            <Hud
              snapshot={snapshot}
              card={card}
              crosshairColour={crosshair === "none" ? "transparent" : (HUD_CROSSHAIRS[crosshair] ?? HUD_CROSSHAIRS.white)}
              hidden={hidden}
              layout={hudLayout}
              edit={paused && pause.page === "hud"}
              selected={pause.zone}
              onSelect={pause.selectZone}
              onPlace={placeHud}
              bare={!plates}
            />
          ) : null}
          {loading ? (
            <div className="absolute inset-0 flex flex-col bg-void/80">
              <ScreenLoading />
            </div>
          ) : null}
        </div>
      ) : null}
      <DeathScreen
        open={offer !== null}
        wave={wave}
        credits={live?.credits ?? profile.roy ?? 0}
        left={offer?.seconds ?? 0}
        paying={offer?.paying}
        onAccept={() => secondChance?.(true)}
        onDecline={() => secondChance?.(false)}
      />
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
