import { describe, expect, it, vi } from 'vitest'
import {
  PLAYER_CONSTANTS,
  PLAYER_POSTURES,
  PLAYER_VIEWS,
} from '../core/constants.js'
import { EventBus } from '../core/event-bus.js'
import { ACTOR_EVENTS } from './actor.js'
import { Player } from './player.js'

function createPlayer(options = {}) {
  return new Player({ id: 1, events: new EventBus(), ...options })
}

describe('Player', () => {
  it('is a player actor with the gameplay body and movement defaults', () => {
    const player = createPlayer({ position: { x: 2, y: 0, z: -3 } })

    expect(player.type).toBe('player')
    expect(player.alive).toBe(true)
    expect(player.hp).toBe(PLAYER_CONSTANTS.MAX_HP)
    expect(player.radius).toBe(0.4)
    expect(player.height).toBe(1.78)
    expect(player.position).toEqual({ x: 2, y: 0, z: -3 })
    expect(player.feetY).toBe(0)
    expect(player.yaw).toBe(0)
    expect(player.pitch).toBe(0)
    expect(player.velocity).toEqual({ x: 0, y: 0, z: 0 })
    expect(player.grounded).toBe(true)
    expect(player.moveIntent).toEqual({ x: 0, z: 0 })
    expect(player.jumpIntent).toBe(false)
    expect(player.moving).toBe(false)
    expect(player.walkPhase).toBe(0)
    expect(player.bobTime).toBe(0)
    expect(player.viewMode).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(player.posture).toBe(PLAYER_POSTURES.STANDING)
  })

  it('is male by default, accepts a female body and rejects unknown ones', () => {
    expect(createPlayer().body).toBe('male')
    expect(createPlayer({ body: 'female' }).body).toBe('female')
    expect(() => createPlayer({ body: 'toString' })).toThrow(RangeError)
  })

  it('has brown hair by default, accepts a dye and rejects unknown ones', () => {
    expect(createPlayer().hairDye).toBe('brown')
    expect(createPlayer({ hairDye: 'red' }).hairDye).toBe('red')
    expect(() => createPlayer({ hairDye: 'toString' })).toThrow(RangeError)
  })

  it('toggles between first and third person and rejects unknown views', () => {
    const player = createPlayer()

    expect(player.toggleView()).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.toggleView()).toBe(PLAYER_VIEWS.THIRD_PERSON)

    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.viewMode).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(() => player.setViewMode('orbit')).toThrow(RangeError)
  })

  it('uses the first-person view when dead, as the legacy camera did', () => {
    const player = createPlayer()

    expect(player.isFirstPersonView()).toBe(false)
    expect(createPlayer().isFirstPersonView()).toBe(false)

    player.die()
    expect(player.isFirstPersonView()).toBe(true)
  })

  it('exposes the posture states the character representation follows', () => {
    const player = createPlayer()

    for (const posture of Object.values(PLAYER_POSTURES)) {
      player.setPosture(posture)
      expect(player.posture).toBe(posture)
    }
    expect(() => player.setPosture('sitting')).toThrow(RangeError)
  })

  it('keeps the shared actor damage pipeline and events', () => {
    const events = new EventBus()
    const player = createPlayer({ events })
    const hit = vi.fn()
    events.on(ACTOR_EVENTS.HIT, hit)

    expect(player.isAttacked(30)).toBe(30)
    expect(player.hp).toBe(70)
    expect(hit).toHaveBeenCalledWith({
      actor: player,
      damage: 30,
      source: null,
    })
  })
})
