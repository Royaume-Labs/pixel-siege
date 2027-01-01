import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { HudPlayerCard } from "@/types/hud"
import { useGame } from "@/engine/game/context"
import { hudSnapshot } from "@/engine/game/hud-snapshot"
import { usePlayer } from "@/app/providers/player-provider"
import { useRunNotices } from "@/app/layout/run/notices"
import { ScreenLoading } from "@/app/router/screen-host"
import { Hud, HUD_CROSSHAIRS } from "@/components/game/hud/hud"
import { useToast } from "@/components/ui/toast-provider"
import { PauseMenu } from "@/features/pause/menu"
import { pushOverlay, popOverlay } from "@/hooks/use-escape"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

/** The states a run lives in, from its start to its end. */
const IN_RUN: readonly GameState[] = [GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP, GAME_STATES.END]

/** Above the shell and its bar, under what the interface says and asks. */
const ON_STAGE = "z-[calc(var(--z-toast)-1)]"
/** Behind the shell: the menus draw their own scene over the game. */
const BACKSTAGE = "-z-10 pointer-events-none"

const subscribeMouse = (notify: () => void) => {
  document.addEventListener("pointerlockchange", notify)
  return () => document.removeEventListener("pointerlockchange", notify)
}
const mouseHeld = () => document.pointerLockElement !== null

/** A pause of the game, counted so that the one the player left waiting is told from the next. */
interface Pause {
  count: number
  /** Whether its menu stands. */
  open: boolean
}

/**
 * The game's canvas under everything, and the run over everything: the HUD
 * over the scene, the pause over the frozen scene. Out of a run the shell
 * covers the canvas; the run takes the window back.
 */
export const RunStage = () => {
  const { canvas, game, state, live, loading, settings, standing, flow } = useGame()
  const { run, profile, abandonRun } = usePlayer()
  const { toast } = useToast()
  useRunNotices()

  const mouse = useSyncExternalStore(subscribeMouse, mouseHeld, () => true)
  const [pause, setPause] = useState<Pause>({ count: 0, open: false })
  /** The pause whose menu closed on another screen of the shell: the run waits there until it is taken up again. */
  const [left, setLeft] = useState<Pause["count"] | null>(null)
  const was = useRef<GameState>(state)
  /** The pause its menu was opened for: one closes on a resume only once its menu stood. */
  const openedFor = useRef(0)
  const pausedAt = useRef("")
  /** Whether Escape is down, and whether the mouse waits for its release. */
  const escape = useRef({ down: false, lockAfter: false })

  const onStage = IN_RUN.includes(state) && !(state === GAME_STATES.PAUSED && left === pause.count)

  // The shell yields Escape to the run: the game pauses on it, the pause closes on it.
  useEffect(() => {
    if (!onStage) return undefined
    const overlay = Symbol("run")
    pushOverlay(overlay)
    return () => popOverlay(overlay)
  }, [onStage])

  // Each pause of the game opens its menu, where the player stands.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED && was.current !== GAME_STATES.PAUSED) {
      const count = pause.count + 1
      openedFor.current = count
      pausedAt.current = window.location.pathname
      setPause({ count, open: true })
    }
    was.current = state
    // The pause of the moment alone is looked for; the menu is this effect's own.
  }, [state])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape") escape.current.down = true
    }
    const up = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      escape.current.down = false
      // The mouse is asked back once the key is up: a lock asked while Escape is down is taken away by its very press.
      if (!escape.current.lockAfter) return
      escape.current.lockAfter = false
      game?.input.requestPointerLock()
    }
    window.addEventListener("keydown", down, true)
    window.addEventListener("keyup", up, true)
    return () => {
      window.removeEventListener("keydown", down, true)
      window.removeEventListener("keyup", up, true)
    }
  }, [game])

  // The menu of the pause closed: on the run still waiting there the run goes on; on another screen it waits.
  useEffect(() => {
    // Not before its menu stood: the pause that begins opens it, it does not close on it.
    if (pause.open || pause.count !== openedFor.current || state !== GAME_STATES.PAUSED || !game) return
    // The menu navigates after it closes: the address is read once its handler is over.
    const away = window.location.pathname !== pausedAt.current
    setLeft(away ? pause.count : null)
    if (away || !run) return

    flow.resume(!escape.current.down)
  }, [pause, state, run, game, flow])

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
  const snapshot = useMemo(
    () =>
      live
        ? hudSnapshot(live, {
            standing,
            keys: { interact: bindings.interact[0] ?? "", station: bindings["use-station"][0] ?? "", jump: bindings.jump[0] ?? "" },
            mouse: mouse ? "held" : "free",
            fps: settings.display.showFps ? live.fps : undefined,
          })
        : null,
    [live, standing, bindings, mouse, settings.display.showFps],
  )
  const card = useMemo<HudPlayerCard>(() => ({ name: profile.name, level: profile.standing.level, into: profile.standing.into }), [profile])

  return (
    <>
      <div aria-hidden="true" className={cn("fixed inset-0 bg-void", onStage ? ON_STAGE : BACKSTAGE)}>
        <canvas ref={canvas} className="block size-full" />
      </div>
      {onStage ? (
        <div className={cn("pointer-events-none fixed inset-0", ON_STAGE)}>
          {snapshot ? <Hud snapshot={snapshot} card={card} crosshairColour={HUD_CROSSHAIRS[settings.hud.crosshair] ?? HUD_CROSSHAIRS.white} /> : null}
          {loading ? (
            <div className="absolute inset-0 flex flex-col bg-void/80">
              <ScreenLoading />
            </div>
          ) : null}
        </div>
      ) : null}
      <PauseMenu open={pause.open} onClose={() => setPause((last) => ({ ...last, open: false }))} />
    </>
  )
}
