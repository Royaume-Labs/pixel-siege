import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '@/game/core/event-bus'
import { Player } from '@/game/entities/player/player'
import { PLAYER_EVENTS } from '@/game/entities/player/player-state'
import { INPUT_ACTIONS } from '@/game/systems/input/input-bindings'
import { PlayerInteractionSystem } from '@/game/systems/player/player-interaction-system'
import type { InteractionContext, PlayerInteractionSystemOptions } from '@/game/systems/player/player-interaction-system'
import type { World } from '@/game/world/world'
import { createStubInput } from '@/game/systems/player/player-test-world'

function setup(options: Partial<PlayerInteractionSystemOptions> = {}) {
  const events = new EventBus()
  const player = new Player({ id: 1, events })
  const input = createStubInput()
  // An opaque marker: the system only forwards the world to the handlers.
  const world = { marker: true } as unknown as World
  const system = new PlayerInteractionSystem({ input, events, world, ...options })
  return { events, player, input, world, system }
}

describe('PlayerInteractionSystem', () => {
  it('requires an input system and starts with no handler', () => {
    expect(() => new PlayerInteractionSystem()).toThrow(TypeError)
    const { system } = setup()
    expect(system.handlers.size).toBe(0)
    expect(system.disposed).toBe(false)
  })

  it('registers a handler and returns an unregister function', () => {
    const { system } = setup()
    const interact = vi.fn(() => true)

    const unregister = system.register('chest', { interact })

    expect(system.handlers.has('chest')).toBe(true)
    expect(unregister()).toBe(true)
    expect(system.handlers.has('chest')).toBe(false)
    expect(unregister()).toBe(false)
  })

  it('rejects invalid registrations', () => {
    const { system } = setup()

    expect(() => system.register('', { interact() {} })).toThrow(TypeError)
    // @ts-expect-error invalid input on purpose
    expect(() => system.register(null, { interact() {} })).toThrow(TypeError)
    // @ts-expect-error invalid input on purpose
    expect(() => system.register('chest', null)).toThrow(TypeError)
    // @ts-expect-error invalid input on purpose
    expect(() => system.register('chest', {})).toThrow(/interact/)
    system.register('chest', { interact() {} })
    expect(() => system.register('chest', { interact() {} })).toThrow(/already registered/)
  })

  it('dispatches the interact edge to the first handler that handles it', () => {
    const { events, player, input, world, system } = setup()
    const interacted = vi.fn()
    events.on(PLAYER_EVENTS.INTERACTED, interacted)
    const chest = vi.fn((_context: InteractionContext) => true)
    const pickup = vi.fn(() => true)
    system.register('chest', {
      interact: (context: InteractionContext) => {
        expect(context.player).toBe(player)
        expect(context.world).toBe(world)
        expect(context.events).toBe(events)
        return chest(context)
      },
    })
    system.register('pickup', { interact: pickup })
    input.pressed.add(INPUT_ACTIONS.INTERACT)

    const result = system.update(0.016, player)

    expect(result).toEqual({ id: 'chest', result: true })
    expect(chest).toHaveBeenCalledTimes(1)
    expect(pickup).not.toHaveBeenCalled()
    expect(interacted).toHaveBeenCalledTimes(1)
    expect(interacted.mock.calls[0][0]).toEqual({ player, interaction: 'chest' })
  })

  it('skips disabled handlers and handlers that report no interaction', () => {
    const { events, player, system } = setup()
    const interacted = vi.fn()
    events.on(PLAYER_EVENTS.INTERACTED, interacted)
    const disabled = vi.fn(() => true)
    const declined = vi.fn(() => false)
    const handled = vi.fn(() => 'opened')
    system.register('disabled', {
      enabled: () => false,
      interact: disabled,
    })
    system.register('declined', { interact: declined })
    system.register('handled', { interact: handled })

    const result = system.interact(player)

    expect(result).toEqual({ id: 'handled', result: 'opened' })
    expect(disabled).not.toHaveBeenCalled()
    expect(declined).toHaveBeenCalledTimes(1)
    expect(handled).toHaveBeenCalledTimes(1)
    expect(interacted).toHaveBeenCalledTimes(1)
  })

  it('returns null and emits nothing when no handler handles the interaction', () => {
    const { events, player, system } = setup()
    const interacted = vi.fn()
    events.on(PLAYER_EVENTS.INTERACTED, interacted)
    system.register('chest', {
      interact: () => false,
    })

    expect(system.interact(player)).toBeNull()
    expect(interacted).not.toHaveBeenCalled()
  })

  it('offers a key only to the handlers bound to it', () => {
    const { player, input, system } = setup()
    const chest = vi.fn(() => true)
    const station = vi.fn(() => true)
    system.register('chest', { interact: chest })
    system.register('station', { action: INPUT_ACTIONS.USE_STATION, interact: station })

    input.pressed.add(INPUT_ACTIONS.INTERACT)
    expect(system.update(0.016, player)).toEqual({ id: 'chest', result: true })
    expect(station).not.toHaveBeenCalled()

    input.endFrame()
    input.pressed.add(INPUT_ACTIONS.USE_STATION)
    expect(system.update(0.016, player)).toEqual({ id: 'station', result: true })
    expect(chest).toHaveBeenCalledTimes(1)

    // A handler that declines leaves the key to the next one bound to it.
    input.endFrame()
    station.mockReturnValue(false)
    const other = vi.fn(() => 'opened')
    system.register('other', { action: INPUT_ACTIONS.USE_STATION, interact: other })
    input.pressed.add(INPUT_ACTIONS.USE_STATION)
    expect(system.update(0.016, player)).toEqual({ id: 'other', result: 'opened' })
    expect(station).toHaveBeenCalledTimes(2)
    expect(system.interact(player, INPUT_ACTIONS.USE_STATION)).toEqual({ id: 'other', result: 'opened' })
  })

  it('only reacts to the interact press edge and not to held frames', () => {
    const { player, input, system } = setup()
    const interact = vi.fn(() => true)
    system.register('chest', { interact })

    expect(system.update(0.016, player)).toBeNull()
    expect(interact).not.toHaveBeenCalled()

    input.pressed.add(INPUT_ACTIONS.INTERACT)
    system.update(0.016, player)
    expect(interact).toHaveBeenCalledTimes(1)

    input.endFrame()
    system.update(0.016, player)
    expect(interact).toHaveBeenCalledTimes(1)
  })

  it('does nothing without a player, for a dead player or once disposed', () => {
    const { player, input, system } = setup()
    const interact = vi.fn(() => true)
    system.register('chest', { interact })
    input.pressed.add(INPUT_ACTIONS.INTERACT)

    // @ts-expect-error invalid input on purpose
    expect(system.update(0.016, null)).toBeNull()
    // @ts-expect-error invalid input on purpose
    expect(system.interact(null)).toBeNull()

    player.die()
    expect(system.update(0.016, player)).toBeNull()
    expect(interact).not.toHaveBeenCalled()

    input.pressed.add(INPUT_ACTIONS.INTERACT)
    system.dispose()
    expect(system.update(0.016, player)).toBeNull()
    expect(system.interact(player)).toBeNull()
    expect(interact).not.toHaveBeenCalled()
  })

  it('lets handlers register and unregister without touching the movement system', () => {
    const { player, system } = setup()
    const first = vi.fn(() => false)
    const second = vi.fn(() => true)
    system.register('first', { interact: first })
    const unregister = system.register('second', { interact: second })

    system.interact(player)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)

    unregister()
    first.mockReturnValue(true)
    expect(system.interact(player)).toEqual({ id: 'first', result: true })
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('clears its handlers and references idempotently on dispose', () => {
    const { system } = setup()
    system.register('chest', { interact() {} })

    system.dispose()
    system.dispose()

    expect(system.disposed).toBe(true)
    expect(system.handlers.size).toBe(0)
    expect(system.input).toBeNull()
    expect(system.events).toBeNull()
    expect(system.world).toBeNull()
    expect(() => system.register('pickup', { interact() {} })).toThrow(/disposed/)
  })
})
