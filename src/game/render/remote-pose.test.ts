import { describe, expect, it } from 'vitest'

import { EventBus } from '@/game/core/event-bus'
import { Player } from '@/game/entities/player/player'
import { RemotePose } from '@/game/render/remote-pose'

const playerAt = (x: number, z: number, yaw = 0) => {
  const player = new Player({ id: 2, events: new EventBus() })
  player.position.x = x
  player.position.z = z
  player.yaw = yaw
  return player
}

describe('RemotePose', () => {
  it('starts where its player stands', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }

    pose.update(1 / 60, playerAt(3, 5, 1), out)

    expect(out).toEqual({ x: 3, y: 0, z: 5, yaw: 1 })
  })

  it('closes only part of the gap each frame', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }
    pose.update(1 / 60, playerAt(0, 0), out)

    pose.update(1 / 60, playerAt(3, 0), out)

    expect(out.x).toBeGreaterThan(0)
    expect(out.x).toBeLessThan(3)
  })

  it('reaches its player after a moment of frames', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }
    pose.update(1 / 60, playerAt(0, 0), out)

    for (let frame = 0; frame < 300; frame++) pose.update(1 / 60, playerAt(3, 0), out)

    expect(out.x).toBeCloseTo(3, 3)
  })

  it('is placed at once where its player appears far away', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }
    pose.update(1 / 60, playerAt(0, 0), out)

    pose.update(1 / 60, playerAt(50, 0), out)

    expect(out.x).toBe(50)
  })

  it('turns by the shortest way around', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }
    pose.update(1 / 60, playerAt(0, 0, 3), out)

    pose.update(1 / 60, playerAt(0, 0, -3), out)

    expect(out.yaw).toBeGreaterThan(3)
    expect(out.yaw).toBeLessThan(Math.PI * 2)
  })

  it('stands still when no time passes', () => {
    const pose = new RemotePose()
    const out = { x: 0, y: 0, z: 0, yaw: 0 }
    pose.update(1 / 60, playerAt(0, 0), out)
    pose.update(1 / 60, playerAt(2, 0), out)
    const reached = out.x

    pose.update(0, playerAt(2, 0), out)

    expect(out.x).toBe(reached)
  })
})
