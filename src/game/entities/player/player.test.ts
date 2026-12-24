import { describe, expect, it, vi } from 'vitest'
import { PLAYER_POSTURES } from '../../core/constants.ts'
import { ACTOR_EVENTS } from '../actor.ts'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from './player.ts'
import { PlayerMovement } from '../../components/player/player-movement.ts'
import {
  PLAYER_ANIMATION_STATES,
  PLAYER_DIMENSIONS,
  PLAYER_EVENTS,
  PLAYER_VIEWS,
} from './player-state.ts'

function createPlayer(options = {}) {
  const events = new EventBus()
  return {
    events,
    player: new Player({ id: 1, events, ...options }),
  }
}

describe('Player', () => {
  it('is male by default, accepts a female body and rejects unknown ones', () => {
    expect(createPlayer().player.body).toBe('male')
    expect(createPlayer({ body: 'female' }).player.body).toBe('female')
    expect(() => createPlayer({ body: 'toString' })).toThrow(RangeError)
  })

  it('has brown hair by default, accepts a dye and rejects unknown ones', () => {
    expect(createPlayer().player.hairDye).toBe('brown')
    expect(createPlayer({ hairDye: 'red' }).player.hairDye).toBe('red')
    expect(() => createPlayer({ hairDye: 'toString' })).toThrow(RangeError)
  })

  it('initializes as an Actor with the legacy dimensions and state', () => {
    const { player } = createPlayer({ position: { x: 2, y: 0, z: -3 } })

    expect(player.id).toBe(1)
    expect(player.type).toBe('player')
    expect(player.alive).toBe(true)
    expect(player.position).toEqual({ x: 2, y: 0, z: -3 })
    expect(player.feetY).toBe(0)
    expect(player.maxHp).toBe(100)
    expect(player.hp).toBe(100)
    expect(player.radius).toBe(PLAYER_DIMENSIONS.radius)
    expect(player.height).toBe(PLAYER_DIMENSIONS.height)
    expect(player.radius).toBe(0.4)
    expect(player.height).toBe(1.78)
    expect(player.vy).toBe(0)
    expect(player.yaw).toBe(Math.PI)
    expect(player.pitch).toBe(0)
    expect(player.view).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(player.viewMode).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(player.posture).toBe(PLAYER_POSTURES.STANDING)
    expect(player.movement).toBeInstanceOf(PlayerMovement)
    expect(player.isFirstPersonView()).toBe(false)
    expect(player.grounded).toBe(true)
    expect(player.isImmune()).toBe(false)
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.IDLE)
  })

  it('defaults to the world origin with a run-unique default id', () => {
    const { player } = createPlayer()

    expect(player.id).toBe(1)
    expect(player.position).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('rejects invalid actor options and views', () => {
    const events = new EventBus()
    expect(() => new Player({ id: 0, events })).toThrow(/id/)
    expect(() => new Player({ id: 1, events, maxHp: 0 })).toThrow(/maxHp/)
    // @ts-expect-error -- deliberately invalid options
    expect(() => new Player({ id: 1, events, view: 'top-down' })).toThrow(
      /view/,
    )
    // @ts-expect-error -- deliberately invalid options
    expect(() => new Player({ id: 1, events, posture: 'backflip' })).toThrow(
      /posture/,
    )
    const { player } = createPlayer()
    // @ts-expect-error -- deliberately invalid options
    expect(() => player.setViewMode('top-down')).toThrow(/view/)
    // @ts-expect-error -- deliberately invalid options
    expect(() => player.setPosture('backflip')).toThrow(/posture/)
    // @ts-expect-error -- deliberately invalid options
    expect(() => new Player({ id: 1 })).toThrow(/event bus/)
  })

  it('keeps feetY as an alias of position.y', () => {
    const { player } = createPlayer()

    player.feetY = 2.5
    expect(player.position.y).toBe(2.5)

    player.position.y = 1.25
    expect(player.feetY).toBe(1.25)
  })

  it('resets transform, health, timers and movement for a new run', () => {
    const { events, player } = createPlayer()
    const hit = vi.fn()
    events.on(ACTOR_EVENTS.HIT, hit)

    player.isAttacked(30)
    expect(player.hp).toBe(70)

    player.yaw = 1
    player.pitch = 0.5
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    player.setPosture(PLAYER_POSTURES.CROUCHED)
    player.vy = 3
    player.invuln = 0.5
    player.hurtT = 0.2
    player.recoil = 0.7
    player.shieldT = 1
    player.shieldCd = 2
    player.movement.slamming = true
    player.movement.dashT = 0.1
    player.movement.onGround = false
    player.movement.moving = true

    player.reset({ position: { x: 4, y: 0, z: -2 } })

    expect(player.position).toEqual({ x: 4, y: 0, z: -2 })
    expect(player.alive).toBe(true)
    expect(player.hp).toBe(100)
    expect(player.yaw).toBe(Math.PI)
    expect(player.pitch).toBe(0)
    expect(player.vy).toBe(0)
    expect(player.invuln).toBe(0)
    expect(player.hurtT).toBe(0)
    expect(player.recoil).toBe(0)
    expect(player.shieldT).toBe(0)
    expect(player.shieldCd).toBe(0)
    expect(player.movement.slamming).toBe(false)
    expect(player.movement.dashT).toBe(0)
    expect(player.movement.onGround).toBe(true)
    expect(player.movement.moving).toBe(false)
    expect(player.posture).toBe(PLAYER_POSTURES.STANDING)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
  })

  it('exposes the view aliases and the first-person rule for dead players', () => {
    const { player } = createPlayer()

    expect(player.isFirstPersonView()).toBe(false)
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    player.viewMode = PLAYER_VIEWS.THIRD_PERSON
    expect(player.view).toBe(PLAYER_VIEWS.THIRD_PERSON)

    player.die()
    expect(player.isFirstPersonView()).toBe(true)
  })

  it('keeps grounded, moving, walkPhase and bobTime bound to the movement component', () => {
    const { player } = createPlayer()

    player.grounded = false
    player.moving = true
    player.walkPhase = 1.2
    player.bobTime = 0.4

    expect(player.movement.onGround).toBe(false)
    expect(player.movement.moving).toBe(true)
    expect(player.movement.walkPhase).toBe(1.2)
    expect(player.movement.bobT).toBe(0.4)
    expect(player.moving).toBe(true)
    expect(player.walkPhase).toBe(1.2)
    expect(player.bobTime).toBe(0.4)
  })

  it('accepts every posture exposed by PLAYER_POSTURES', () => {
    const { player } = createPlayer()

    for (const posture of Object.values(PLAYER_POSTURES)) {
      player.setPosture(posture)
      expect(player.posture).toBe(posture)
    }
  })

  it('toggles between first-person and third-person and emits the view fact', () => {
    const { events, player } = createPlayer()
    const changed = vi.fn()
    events.on(PLAYER_EVENTS.VIEW_CHANGED, changed)

    expect(player.toggleView()).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(changed).toHaveBeenLastCalledWith({
      player,
      view: PLAYER_VIEWS.FIRST_PERSON,
    })

    expect(player.toggleView()).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(changed).toHaveBeenCalledTimes(2)
  })

  it('takes damage through Actor, emits facts and dies once', () => {
    const { events, player } = createPlayer()
    const hit = vi.fn()
    const killed = vi.fn()
    events.on(ACTOR_EVENTS.HIT, hit)
    events.on(ACTOR_EVENTS.KILLED, killed)

    expect(player.isAttacked(40)).toBe(40)
    expect(player.hp).toBe(60)
    expect(hit).toHaveBeenCalledWith({
      actor: player,
      damage: 40,
      source: null,
    })
    expect(killed).not.toHaveBeenCalled()

    expect(player.isAttacked(60)).toBe(60)
    expect(player.hp).toBe(0)
    expect(player.alive).toBe(false)
    expect(killed).toHaveBeenCalledTimes(1)
    expect(killed).toHaveBeenCalledWith({ actor: player, source: null })
    expect(player.isAttacked(10)).toBe(0)
    expect(killed).toHaveBeenCalledTimes(1)
  })

  it('heals through Actor without exceeding maxHp and never revives', () => {
    const { player } = createPlayer()

    player.isAttacked(30)
    expect(player.heal(10)).toBe(10)
    expect(player.heal(100)).toBe(20)
    expect(player.hp).toBe(100)

    player.isAttacked(100)
    expect(player.heal(10)).toBe(0)
    expect(player.alive).toBe(false)
  })

  it('ignores damage while invulnerable, shielded or dead', () => {
    const { player } = createPlayer()

    player.invuln = 0.2
    expect(player.isImmune()).toBe(true)
    expect(player.isAttacked(50)).toBe(0)
    expect(player.hp).toBe(100)

    player.invuln = 0
    player.shieldT = 1
    expect(player.isImmune()).toBe(true)
    expect(player.isAttacked(50)).toBe(0)

    player.shieldT = 0
    expect(player.isImmune()).toBe(false)
    expect(player.isAttacked(50)).toBe(50)
  })

  it('die() stops vertical speed, dash and slam state', () => {
    const { player } = createPlayer()
    player.vy = 7
    player.movement.slamming = true
    player.movement.dashT = 0.1
    player.movement.forwardBoost = 4

    player.die()
    player.die()

    expect(player.alive).toBe(false)
    expect(player.vy).toBe(0)
    expect(player.movement.slamming).toBe(false)
    expect(player.movement.dashT).toBe(0)
    expect(player.movement.forwardBoost).toBe(0)
  })

  it('derives the animation state from movement state', () => {
    const { player } = createPlayer()
    const movement = player.movement

    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.IDLE)

    movement.moving = true
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.WALKING)
    movement.speedMultiplier = 1.5
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.RUNNING)
    movement.speedMultiplier = 1
    movement.moving = false

    movement.onGround = false
    player.vy = 2
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.JUMPING)
    player.vy = -2
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.FALLING)
    movement.onGround = true
    player.vy = 0

    player.markLanded()
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.LANDING)
    player.landingTimer = 0

    movement.startDash(0, -1)
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.DASHING)
    movement.dashT = 0

    movement.beginSuperJump(0, -1)
    movement.onGround = false
    expect(player.animationState).toBe(PLAYER_ANIMATION_STATES.SLAMMING)

    player.die()
    expect(player.animationState).toBe(null)
  })

  it('dispose() releases references, is idempotent and keeps the player dead', () => {
    const { player } = createPlayer()
    player.movement.dashT = 0.1

    player.dispose()
    player.dispose()

    expect(player.disposed).toBe(true)
    expect(player.alive).toBe(false)
    expect(player.movement.dashT).toBe(0)
  })
})
