import { GAME_STATES } from "@/game/core/constants"
import type { HudUpdate } from "@/shared/types/hud"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import { WAVES } from "@/game/data/waves"
import type { EnginePort, LiveRun } from "@/engine/port"
import { threePort } from "@/engine/three/port"
import type { useCrates } from "@/engine/server/use-crates"
import type { Game } from "@/game/core/game"
import type { PauseFlow } from "@/engine/game/pause-flow"

/** The states a run stands in, from its first second to its last: over, it is nobody's. */
const IN_RUN: readonly string[] = [GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP]

/** What the page lends the port: the game, what it publishes, the ways into and out of a run, and the purchase of a crate. */
export interface GamePortParts {
  game: Game | null
  /** What the game last published of the run. */
  live: HudUpdate | null
  /** When the run under way started, in milliseconds. */
  startedAt: number
  startRun: (difficulty: string, mode: string) => void
  resumeRun: (id: string) => void
  abandonRun: () => void
  crates: ReturnType<typeof useCrates>
  pause: PauseFlow
}

/** What the run under way is read from: the game's state and difficulty, the figures and the players it publishes, and when the run started. */
export interface LiveRunSource {
  game: {
    state: string
    difficulty: string | DifficultyDefinition
  } | null
  live: {
    run?: Pick<NonNullable<HudUpdate["run"]>, "wave" | "waveCount" | "score" | "kills" | "difficulty"> | null
    players?: HudUpdate["players"]
  } | null
  startedAt: number
  /** The wave the run starts from: its save's when it was taken up again, the first one otherwise. */
  startingWave?: number
}

/** The difficulty the game holds, as a word. */
const difficultyOf = (game: NonNullable<LiveRunSource["game"]>) => (typeof game.difficulty === "string" ? game.difficulty : game.difficulty.id)

/** The run under way as the game holds it: its waves and its score as it publishes them, and nothing before the first one. */
export const liveRunOf = ({ game, live, startedAt, startingWave = 1 }: LiveRunSource): LiveRun | null => {
  if (!game) return null
  if (!IN_RUN.includes(game.state)) return null

  // Before the first wave the game publishes no run: the run to come starts from the wave it was given.
  const { wave, waveCount, score, kills, difficulty } = live?.run ?? {
    wave: startingWave,
    waveCount: WAVES.total,
    score: 0,
    kills: 0,
    difficulty: difficultyOf(game),
  }

  return {
    wave,
    waveCount,
    score,
    kills,
    difficulty,
    startedAt,
    players: live?.players ?? [],
  }
}

/**
 * The port the interface is given: the previews and the room of an opening
 * are the Three.js ones of `engine/three/`; the sounds and the runs are the
 * game's. Read at each call, so the port is made once.
 */
export const gamePort = (current: () => GamePortParts): EnginePort => ({
  ...threePort,
  playSound: (id) => current().game?.playInterfaceSound(id),
  startRun: (difficulty, mode) => current().startRun(difficulty, mode),
  resumeRun: (id) => current().resumeRun(id),
  abandonRun: () => current().abandonRun(),
  onPauseRequested: (open) => current().pause.listen(open),
  setPaused: (paused) => current().pause.setPaused(paused),
  secondChance: (accept) => current().pause.secondChance(accept),
  runInProgress: () => liveRunOf(current()),
  // The crate paid for may be bought again once the room of its opening is gone.
  crateRoom: async (canvas, crate, signal) => {
    const room = await threePort.crateRoom?.(canvas, crate, signal)
    if (!room) throw new Error("The game draws no room")

    return {
      ...room,
      dispose: () => {
        room.dispose()
        current().crates.release()
      },
    }
  },
})
