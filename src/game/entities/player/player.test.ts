import { describe, expect, it, vi } from "vitest"
import { PLAYER_POSTURES } from "@/game/core/constants"
import { ACTOR_EVENTS } from "@/game/entities/actor"
import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { PlayerMovement } from "@/game/components/player/player-movement"
import { PLAYER_DIMENSIONS, PLAYER_EVENTS, PLAYER_VIEWS } from "@/game/entities/player/player-state"

const createPlayer = (options = {}) => {
  const events = new EventBus()
  return {
    events,
    player: new Player({ id: 1, events, ...options }),
  }
}

describe("Player", () => {
  it("initializes as an Actor at the start of a run", () => {
    const { player } = createPlayer({
      position: { x: 2, y: 0, z: -3 },
    })

    expect(player.id).toBe(1)
    expect(player.type).toBe("player")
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
  })

  it("resets transform, health, timers and movement for a new run", () => {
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

    player.reset({
      position: { x: 4, y: 0, z: -2 },
    })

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

  it("exposes the view aliases and the first-person rule for dead players", () => {
    const { player } = createPlayer()

    expect(player.isFirstPersonView()).toBe(false)
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    player.viewMode = PLAYER_VIEWS.THIRD_PERSON
    expect(player.view).toBe(PLAYER_VIEWS.THIRD_PERSON)

    player.die()
    expect(player.isFirstPersonView()).toBe(true)
  })

  it("toggles between first-person and third-person and emits the view fact", () => {
    const { events, player } = createPlayer()
    const changed = vi.fn()
    events.on(PLAYER_EVENTS.VIEW_CHANGED, changed)

    expect(player.toggleView()).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(player.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(changed).toHaveBeenLastCalledWith({ player, view: PLAYER_VIEWS.FIRST_PERSON })

    expect(player.toggleView()).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(changed).toHaveBeenCalledTimes(2)
  })

  it("ignores damage while invulnerable, shielded or dead", () => {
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

  it("die() stops vertical speed, dash and slam state", () => {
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

  it("dispose() releases references, is idempotent and keeps the player dead", () => {
    const { player } = createPlayer()
    player.movement.dashT = 0.1

    player.dispose()
    player.dispose()

    expect(player.disposed).toBe(true)
    expect(player.alive).toBe(false)
    expect(player.movement.dashT).toBe(0)
  })
})
