import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '@/game/core/event-bus'

describe('EventBus', () => {
  it('calls every listener registered for an event with the payload', () => {
    const bus = new EventBus<string>()
    const first = vi.fn()
    const second = vi.fn()

    bus.on('actor-hit', first)
    bus.on('actor-hit', second)
    bus.emit('actor-hit', { damage: 12 })

    expect(first).toHaveBeenCalledTimes(1)
    expect(first).toHaveBeenCalledWith({ damage: 12 })
    expect(second).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledWith({ damage: 12 })
  })

  it('does not call listeners of other events', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()

    bus.on('actor-hit', listener)
    bus.emit('actor-killed', { id: 1 })

    expect(listener).not.toHaveBeenCalled()
  })

  it('is safe to emit an event without listeners', () => {
    const bus = new EventBus<string>()

    expect(() => bus.emit('wave-started', { wave: 1 })).not.toThrow()
  })

  it('returns an unsubscribe function from on()', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()
    const unsubscribe = bus.on('wave-started', listener)

    unsubscribe()
    bus.emit('wave-started', { wave: 1 })
    expect(listener).not.toHaveBeenCalled()

    // A second call is harmless.
    expect(() => unsubscribe()).not.toThrow()
  })

  it('removes a listener with off()', () => {
    const bus = new EventBus<string>()
    const kept = vi.fn()
    const removed = vi.fn()

    bus.on('weapon-fired', kept)
    bus.on('weapon-fired', removed)
    expect(bus.off('weapon-fired', removed)).toBe(true)
    bus.emit('weapon-fired', {})

    expect(kept).toHaveBeenCalledTimes(1)
    expect(removed).not.toHaveBeenCalled()
  })

  it('ignores off() for unknown events or listeners', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()

    bus.on('weapon-fired', listener)
    expect(bus.off('unknown-event', listener)).toBe(false)
    expect(bus.off('weapon-fired', vi.fn())).toBe(false)
    expect(bus.off('weapon-fired', listener)).toBe(true)
  })

  it('ignores duplicate registration of the same listener on an event', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()

    bus.on('actor-hit', listener)
    bus.on('actor-hit', listener)
    bus.emit('actor-hit')

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('executes once() listeners only once', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()

    bus.once('run-ended', listener)
    bus.emit('run-ended', { victory: true })
    bus.emit('run-ended', { victory: false })

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith({ victory: true })
  })

  it('allows unsubscribing a once() listener before it fires', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()
    const unsubscribe = bus.once('run-ended', listener)

    unsubscribe()
    bus.emit('run-ended')

    expect(listener).not.toHaveBeenCalled()
  })

  it('can register the same listener again after a once() emission', () => {
    const bus = new EventBus<string>()
    const listener = vi.fn()

    bus.once('run-ended', listener)
    bus.emit('run-ended')
    bus.once('run-ended', listener)
    bus.emit('run-ended')

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('handles a listener removing another one during emission', () => {
    const bus = new EventBus<string>()
    const calls: unknown[] = []
    const removed = vi.fn(() => calls.push('removed'))
    const remover = vi.fn(() => {
      calls.push('remover')
      bus.off('game-state-changed', removed)
    })

    bus.on('game-state-changed', remover)
    bus.on('game-state-changed', removed)
    bus.emit('game-state-changed')

    expect(calls).toEqual(['remover'])
    expect(removed).not.toHaveBeenCalled()

    bus.emit('game-state-changed')
    expect(calls).toEqual(['remover', 'remover'])
  })

  it('keeps calling the other listeners when one removes itself', () => {
    const bus = new EventBus<string>()
    let unsubscribe = () => {}
    const selfRemoving = vi.fn(() => unsubscribe())
    const other = vi.fn()

    unsubscribe = bus.on('actor-hit', selfRemoving)
    bus.on('actor-hit', other)
    bus.emit('actor-hit')
    bus.emit('actor-hit')

    expect(selfRemoving).toHaveBeenCalledTimes(1)
    expect(other).toHaveBeenCalledTimes(2)
  })

  it('does not call listeners added during the same emission', () => {
    const bus = new EventBus<string>()
    const added = vi.fn()
    const adder = vi.fn(() => bus.on('wave-started', added))

    bus.on('wave-started', adder)
    bus.emit('wave-started')

    expect(adder).toHaveBeenCalledTimes(1)
    expect(added).not.toHaveBeenCalled()

    bus.emit('wave-started')
    expect(added).toHaveBeenCalledTimes(1)
  })

  it('stops calling listeners when clear() is called during emission', () => {
    const bus = new EventBus<string>()
    const after = vi.fn()
    const clearing = vi.fn(() => bus.clear())

    bus.on('actor-hit', clearing)
    bus.on('actor-hit', after)
    bus.emit('actor-hit')

    expect(clearing).toHaveBeenCalledTimes(1)
    expect(after).not.toHaveBeenCalled()
  })

  it('clears every listener of every event with clear()', () => {
    const bus = new EventBus<string>()
    const first = vi.fn()
    const second = vi.fn()

    bus.on('actor-hit', first)
    bus.once('wave-started', second)
    bus.clear()
    bus.emit('actor-hit')
    bus.emit('wave-started')

    expect(first).not.toHaveBeenCalled()
    expect(second).not.toHaveBeenCalled()
  })

  it('rejects invalid event names and listeners', () => {
    const bus = new EventBus<string>()

    expect(() => bus.on('', vi.fn())).toThrow(TypeError)
    // @ts-expect-error -- deliberately invalid input
    expect(() => bus.on(42, vi.fn())).toThrow(TypeError)
    // @ts-expect-error -- deliberately invalid input
    expect(() => bus.on('actor-hit', null)).toThrow(TypeError)
    // @ts-expect-error -- deliberately invalid input
    expect(() => bus.once('actor-hit', 'listener')).toThrow(TypeError)
  })
})
