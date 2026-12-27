import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_DELTA_TIME, MAX_DELTA_TIME } from '@/game/core/constants'
import { GameLoop } from '@/game/core/game-loop'

function createLoopHarness() {
  let nextId = 1
  let currentTime = 0
  const pendingFrames = new Map()

  const requestFrame = vi.fn((callback) => {
    const frameId = nextId
    nextId += 1
    pendingFrames.set(frameId, callback)
    return frameId
  })
  const cancelFrame = vi.fn((frameId) => {
    pendingFrames.delete(frameId)
  })
  const now = vi.fn(() => currentTime)
  const game = { update: vi.fn(), render: vi.fn() }
  const loop = new GameLoop(game, { requestFrame, cancelFrame, now })

  return {
    loop,
    game,
    requestFrame,
    cancelFrame,
    now,
    pendingFrames,
    setTime(time: number) {
      currentTime = time
    },
    runFrame(timestamp: number) {
      const callbacks = [...pendingFrames.values()]
      pendingFrames.clear()
      currentTime = timestamp

      for (const callback of callbacks) callback(timestamp)
    },
    takePendingCallback() {
      const [frameId, callback] = [...pendingFrames.entries()][0]
      pendingFrames.delete(frameId)
      return callback
    },
  }
}

describe('GameLoop', () => {
  it('rejects a game without update() and render()', () => {
    // @ts-expect-error deliberately invalid
    expect(() => new GameLoop()).toThrow(TypeError)
    // @ts-expect-error deliberately invalid
    expect(() => new GameLoop({ update: vi.fn() })).toThrow(TypeError)
    // @ts-expect-error deliberately invalid
    expect(() => new GameLoop({ render: vi.fn() })).toThrow(TypeError)
  })

  it('requests one frame on start and uses the current clock as reference', () => {
    const harness = createLoopHarness()
    harness.setTime(1000)

    harness.loop.start()

    expect(harness.loop.running).toBe(true)
    expect(harness.requestFrame).toHaveBeenCalledTimes(1)
    expect(harness.now).toHaveBeenCalledTimes(1)
    expect(harness.loop.lastTime).toBe(1000)
    expect(harness.pendingFrames.size).toBe(1)
  })

  it('computes dt in seconds and calls update(dt) then render()', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(16)

    expect(harness.game.update).toHaveBeenCalledTimes(1)
    expect(harness.game.update).toHaveBeenCalledWith(0.016)
    expect(harness.game.render).toHaveBeenCalledTimes(1)
    expect(harness.game.update.mock.invocationCallOrder[0]).toBeLessThan(harness.game.render.mock.invocationCallOrder[0])
  })

  it('chains frames with the elapsed time between animation frames', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(16)
    harness.runFrame(32)
    harness.runFrame(48)

    expect(harness.game.update.mock.calls).toEqual([
      [0.016],
      [0.016],
      [0.016],
    ])
    expect(harness.game.render).toHaveBeenCalledTimes(3)
    expect(harness.pendingFrames.size).toBe(1)
  })

  it('clamps delta time to MAX_DELTA_TIME', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(1000)

    expect(MAX_DELTA_TIME).toBe(0.05)
    expect(harness.game.update).toHaveBeenCalledWith(MAX_DELTA_TIME)
  })

  it('falls back to DEFAULT_DELTA_TIME when time does not advance', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(0)

    expect(DEFAULT_DELTA_TIME).toBe(0.016)
    expect(harness.game.update).toHaveBeenCalledWith(DEFAULT_DELTA_TIME)
  })

  it('falls back to DEFAULT_DELTA_TIME on a backwards timestamp', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(100)
    harness.runFrame(40)

    expect(harness.game.update.mock.calls).toEqual([
      [0.05],
      [0.016],
    ])
  })

  it('does not start a second loop when start() is called twice', () => {
    const harness = createLoopHarness()

    harness.loop.start()
    harness.loop.start()

    expect(harness.requestFrame).toHaveBeenCalledTimes(1)
    expect(harness.pendingFrames.size).toBe(1)

    harness.runFrame(16)
    expect(harness.game.update).toHaveBeenCalledTimes(1)
    expect(harness.game.render).toHaveBeenCalledTimes(1)
  })

  it('stops the loop and cancels the pending frame', () => {
    const harness = createLoopHarness()
    harness.loop.start()
    const pendingId = [...harness.pendingFrames.keys()][0]

    harness.loop.stop()

    expect(harness.loop.running).toBe(false)
    expect(harness.cancelFrame).toHaveBeenCalledWith(pendingId)
    expect(harness.cancelFrame).toHaveBeenCalledTimes(1)
    expect(harness.pendingFrames.size).toBe(0)
    expect(harness.loop.frameId).toBeNull()
    expect(harness.loop.lastTime).toBeNull()
  })

  it('ignores a stale frame callback after stop()', () => {
    const harness = createLoopHarness()
    harness.loop.start()
    const staleCallback = harness.takePendingCallback()

    harness.loop.stop()
    staleCallback(16)

    expect(harness.game.update).not.toHaveBeenCalled()
    expect(harness.game.render).not.toHaveBeenCalled()
  })

  it('does nothing when stop() is called while not running', () => {
    const harness = createLoopHarness()

    harness.loop.stop()
    harness.loop.stop()

    expect(harness.cancelFrame).not.toHaveBeenCalled()
    expect(harness.loop.running).toBe(false)
  })

  it('can restart after stop() with a fresh time reference', () => {
    const harness = createLoopHarness()
    harness.loop.start()
    harness.runFrame(16)

    harness.loop.stop()
    harness.setTime(5000)
    harness.loop.start()
    harness.runFrame(5016)

    expect(harness.loop.running).toBe(true)
    expect(harness.game.update.mock.calls).toEqual([
      [0.016],
      [0.016],
    ])
    expect(harness.game.render).toHaveBeenCalledTimes(2)
    expect(harness.pendingFrames.size).toBe(1)
  })

  it('skips render and next frame when stopped during update()', () => {
    const harness = createLoopHarness()
    harness.game.update.mockImplementation(() => {
      harness.loop.stop()
    })

    harness.loop.start()
    harness.runFrame(16)

    expect(harness.game.update).toHaveBeenCalledTimes(1)
    expect(harness.game.render).not.toHaveBeenCalled()
    expect(harness.pendingFrames.size).toBe(0)
    expect(harness.loop.running).toBe(false)
  })

  it('does not schedule another frame when stopped during render()', () => {
    const harness = createLoopHarness()
    harness.game.render.mockImplementation(() => {
      harness.loop.stop()
    })

    harness.loop.start()
    harness.runFrame(16)

    expect(harness.game.update).toHaveBeenCalledTimes(1)
    expect(harness.game.render).toHaveBeenCalledTimes(1)
    expect(harness.pendingFrames.size).toBe(0)
    expect(harness.loop.running).toBe(false)
  })

  it('does not leave a pending frame when update() throws', () => {
    const harness = createLoopHarness()
    harness.game.update.mockImplementation(() => {
      throw new Error('boom')
    })

    harness.loop.start()
    expect(() => harness.runFrame(16)).toThrow('boom')
    expect(harness.pendingFrames.size).toBe(0)
  })

  it('ignores non-finite timestamps without poisoning lastTime', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    harness.runFrame(16)
    harness.runFrame(Number.NaN)
    harness.runFrame(46)

    expect(harness.game.update.mock.calls).toEqual([
      [0.016],
      [DEFAULT_DELTA_TIME],
      [0.03],
    ])
  })

  it.each([
    [144, 120],
    [144, 60],
    [60, 60],
    [240, 144],
  ])('on a %i Hz screen capped at %i, draws at the cap', (screen, cap) => {
    const harness = createLoopHarness()
    harness.loop.maxFps = cap
    harness.loop.start()

    for (let i = 1; i <= screen; i++) harness.runFrame((i * 1000) / screen)

    const drawn = harness.game.render.mock.calls.length
    expect(Math.abs(drawn - cap)).toBeLessThanOrEqual(1)
  })

  it('does not inflate fps when frames are uneven', () => {
    const harness = createLoopHarness()
    harness.loop.start()

    for (let i = 0, time = 0; i < 200; i++) {
      time += i % 2 ? 5 : 15
      harness.runFrame(time)
    }

    expect(harness.loop.fps).toBeCloseTo(100, -1)
  })
})
