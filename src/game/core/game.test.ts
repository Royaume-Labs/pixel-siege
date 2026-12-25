import { afterEach, describe, expect, it, vi } from 'vitest'
import { CORE_EVENTS, GAME_STATES } from './constants.ts'
import { EventBus } from './event-bus.ts'
import { Game } from './game.ts'
import { GameLoop } from './game-loop.ts'
import { World } from '../world/world.ts'

function createGame() {
  const loop = { start: vi.fn(), stop: vi.fn() }
  // State rules only: an empty world spares a map generation per run.
  const game = new Game({ loop, world: new World() })
  return { game, loop }
}

function reachState(game: Game, state: string) {
  if (state === GAME_STATES.MENU) return
  game.startRun()
  if (state === GAME_STATES.PLAYING) return
  if (state === GAME_STATES.PAUSED) {
    game.pause()
    return
  }
  if (state === GAME_STATES.MODS) {
    game.openMods()
    return
  }
  if (state === GAME_STATES.TARGETING) {
    game.openTargeting()
    return
  }
  if (state === GAME_STATES.SHOP) {
    game.openShop()
    return
  }
  if (state === GAME_STATES.END) {
    game.endRun()
  }
}

type TransitionMethod =
  | 'startRun'
  | 'pause'
  | 'resume'
  | 'openMods'
  | 'closeMods'
  | 'openTargeting'
  | 'closeTargeting'
  | 'openShop'
  | 'closeShop'
  | 'endRun'
  | 'returnToMenu'
  | 'abandonRun'

const TRANSITION_METHODS: TransitionMethod[] = [
  'startRun',
  'pause',
  'resume',
  'openMods',
  'closeMods',
  'openTargeting',
  'closeTargeting',
  'openShop',
  'closeShop',
  'endRun',
  'returnToMenu',
  'abandonRun',
]

const ALLOWED_TRANSITIONS: Record<string, [TransitionMethod, string][]> = {
  [GAME_STATES.MENU]: [['startRun', GAME_STATES.PLAYING]],
  [GAME_STATES.PLAYING]: [
    ['pause', GAME_STATES.PAUSED],
    ['openMods', GAME_STATES.MODS],
    ['openTargeting', GAME_STATES.TARGETING],
    ['openShop', GAME_STATES.SHOP],
    ['endRun', GAME_STATES.END],
  ],
  [GAME_STATES.TARGETING]: [['closeTargeting', GAME_STATES.PLAYING]],
  [GAME_STATES.SHOP]: [['closeShop', GAME_STATES.PLAYING]],
  [GAME_STATES.PAUSED]: [
    ['resume', GAME_STATES.PLAYING],
    ['abandonRun', GAME_STATES.MENU],
  ],
  [GAME_STATES.MODS]: [['closeMods', GAME_STATES.PLAYING]],
  [GAME_STATES.END]: [['returnToMenu', GAME_STATES.MENU]],
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Game', () => {
  it('starts in the menu state with empty clock and core dependencies', () => {
    const { game, loop } = createGame()

    expect(game.state).toBe(GAME_STATES.MENU)
    expect(game.time).toBe(0)
    expect(game.disposed).toBe(false)
    expect(game.events).toBeInstanceOf(EventBus)
    expect(game.loop).toBe(loop)
  })

  it('creates its own EventBus and GameLoop by default', () => {
    const game = new Game()

    expect(game.events).toBeInstanceOf(EventBus)
    expect(game.loop).toBeInstanceOf(GameLoop)
    expect((game.loop as GameLoop).game).toBe(game)
  })

  it('delegates start() and stop() to the loop', () => {
    const { game, loop } = createGame()

    game.start()
    expect(loop.start).toHaveBeenCalledTimes(1)

    game.stop()
    expect(loop.stop).toHaveBeenCalledTimes(1)
  })

  it('dispose() stops the loop, clears listeners and is idempotent', () => {
    const { game, loop } = createGame()
    const listener = vi.fn()
    game.events.on(CORE_EVENTS.GAME_STATE_CHANGED, listener)

    game.dispose()
    game.dispose()

    expect(game.disposed).toBe(true)
    expect(loop.stop).toHaveBeenCalledTimes(1)

    game.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, { state: 'x' })
    expect(listener).not.toHaveBeenCalled()
  })

  it('refuses to start or transition once disposed', () => {
    const { game, loop } = createGame()
    game.dispose()

    expect(() => game.start()).toThrow(/disposed/)
    expect(() => game.startRun()).toThrow(/disposed/)
    expect(() => game.endRun()).toThrow(/disposed/)
    expect(loop.start).not.toHaveBeenCalled()
    expect(game.state).toBe(GAME_STATES.MENU)
  })

  it('accepts every allowed transition', () => {
    for (const [fromState, transitions] of Object.entries(
      ALLOWED_TRANSITIONS,
    )) {
      for (const [method, targetState] of transitions) {
        const { game } = createGame()
        reachState(game, fromState)
        expect(game.state).toBe(fromState)

        game[method]()

        expect(game.state).toBe(targetState)
      }
    }
  })

  it('rejects invalid transitions without changing state or emitting', () => {
    for (const state of Object.values(GAME_STATES)) {
      for (const method of TRANSITION_METHODS) {
        const isAllowed = ALLOWED_TRANSITIONS[state].some(
          ([allowedMethod]) => allowedMethod === method,
        )
        if (isAllowed) continue

        const { game } = createGame()
        reachState(game, state)
        const listener = vi.fn()
        game.events.on(CORE_EVENTS.GAME_STATE_CHANGED, listener)

        expect(() => game[method]()).toThrow(
          `Invalid game state transition: cannot ${method} from state "${state}"`,
        )
        expect(game.state).toBe(state)
        expect(listener).not.toHaveBeenCalled()
      }
    }
  })

  it('emits game-state-changed with the previous and next state', () => {
    const { game } = createGame()
    const listener = vi.fn()
    game.events.on(CORE_EVENTS.GAME_STATE_CHANGED, listener)

    game.startRun()
    game.pause()
    game.resume()
    game.openMods()
    game.closeMods()
    game.endRun()
    game.returnToMenu()

    expect(listener.mock.calls).toEqual([
      [{ state: 'playing', previousState: 'menu' }],
      [{ state: 'paused', previousState: 'playing' }],
      [{ state: 'playing', previousState: 'paused' }],
      [{ state: 'mods', previousState: 'playing' }],
      [{ state: 'playing', previousState: 'mods' }],
      [{ state: 'end', previousState: 'playing' }],
      [{ state: 'menu', previousState: 'end' }],
    ])
  })

  it('accumulates gameplay time only while playing', () => {
    const { game } = createGame()

    game.update(0.02)
    expect(game.time).toBe(0)

    game.startRun()
    game.update(0.02)
    game.update(0.03)
    expect(game.time).toBeCloseTo(0.05)

    game.pause()
    game.update(0.5)
    expect(game.time).toBeCloseTo(0.05)

    game.resume()
    game.update(0.01)
    expect(game.time).toBeCloseTo(0.06)

    game.openMods()
    game.update(0.5)
    expect(game.time).toBeCloseTo(0.06)

    game.closeMods()
    game.endRun()
    game.update(0.5)
    expect(game.time).toBeCloseTo(0.06)

    game.returnToMenu()
    game.update(0.5)
    expect(game.time).toBeCloseTo(0.06)

    game.startRun()
    expect(game.time).toBe(0)
  })

  it('does nothing on update() once disposed', () => {
    const { game } = createGame()
    game.startRun()
    game.dispose()

    game.update(0.5)

    expect(game.time).toBe(0)
  })

  it('keeps render() callable in every state without emitting events', () => {
    for (const state of Object.values(GAME_STATES)) {
      const { game } = createGame()
      reachState(game, state)
      const listener = vi.fn()
      game.events.on(CORE_EVENTS.GAME_STATE_CHANGED, listener)

      expect(() => game.render()).not.toThrow()
      expect(game.state).toBe(state)
      expect(game.time).toBe(0)
      expect(listener).not.toHaveBeenCalled()
    }
  })

  it('runs through its real GameLoop and releases resources on dispose', () => {
    const pendingFrames = new Map()
    let nextFrameId = 1

    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback) => {
        const frameId = nextFrameId
        nextFrameId += 1
        pendingFrames.set(frameId, callback)
        return frameId
      }),
    )
    vi.stubGlobal(
      'cancelAnimationFrame',
      vi.fn((frameId) => {
        pendingFrames.delete(frameId)
      }),
    )

    const game = new Game({ world: new World() })
    const updateSpy = vi.spyOn(game, 'update')
    const renderSpy = vi.spyOn(game, 'render')

    game.start()
    game.start()
    expect(pendingFrames.size).toBe(1)

    const runFrame = (offsetMs: number) => {
      const [frameId, callback] = [...pendingFrames.entries()][0]
      pendingFrames.delete(frameId)
      callback((game.loop as GameLoop).lastTime! + offsetMs)
    }

    // Rendering runs in the menu, gameplay updates do not accumulate time.
    runFrame(16)
    expect(updateSpy).toHaveBeenCalledTimes(1)
    expect(renderSpy).toHaveBeenCalledTimes(1)
    expect(game.time).toBe(0)

    game.startRun()
    runFrame(16)
    expect(renderSpy).toHaveBeenCalledTimes(2)
    expect(game.time).toBeCloseTo(0.016, 5)

    game.pause()
    runFrame(16)
    expect(renderSpy).toHaveBeenCalledTimes(3)
    expect(game.time).toBeCloseTo(0.016, 5)

    game.dispose()
    expect(pendingFrames.size).toBe(0)
    expect(globalThis.cancelAnimationFrame).toHaveBeenCalled()
    expect(game.disposed).toBe(true)
  })
})
