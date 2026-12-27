import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { ENEMY_TUNING } from '@/game/data/enemy-tuning'
import { ZOMBIES } from '@/game/data/zombies/index'
import { ZombieAnimator, type ZombieSource } from '@/game/render/zombie-animator'

const DT = 0.05
const ON_ITS_FEET = 1.6

/** A body with a head, and two clips: the head rises out of the ground, or sways. */
function body() {
  const model = new THREE.Group()
  const head = new THREE.Object3D()
  head.name = 'head'
  head.position.y = ON_ITS_FEET
  model.add(head)
  const track = (property: string, from: number, to: number) => new THREE.NumberKeyframeTrack(`${head.uuid}.${property}`, [0, 1.8], [from, to])
  const emerge = new THREE.AnimationClip('emerge_from_ground', 1.8, [track('position[y]', -2, ON_ITS_FEET)])
  const idle = new THREE.AnimationClip('idle_breathe', 1.8, [track('position[x]', -0.1, 0.1)])

  return {
    head,
    clips: [emerge, idle],
  }
}

describe('ZombieAnimator', () => {
  it('digs out of the ground at its spawn, then stands', () => {
    const { head, clips } = body()
    const zombie: ZombieSource = { id: 0, hp: 100, spawnT: ENEMY_TUNING.spawnTime, spawnDuration: ENEMY_TUNING.spawnTime }
    const animator = new ZombieAnimator(head.parent!, clips, ZOMBIES['zombie-standard'], zombie)

    animator.update(0.5, zombie, 0)
    expect(head.position.y).toBeLessThan(0)

    for (let t = 0; t < ENEMY_TUNING.spawnTime; t += DT) animator.update(DT, zombie, 0)

    expect(head.position.y).toBeCloseTo(ON_ITS_FEET)
  })

  it('digs out again when its spawn time rises', () => {
    const { head, clips } = body()
    const zombie: ZombieSource = { id: 0, hp: 100, spawnT: 0, spawnDuration: ENEMY_TUNING.spawnTime }
    const animator = new ZombieAnimator(head.parent!, clips, ZOMBIES['zombie-standard'], zombie)
    const live = (seconds: number) => {
      for (let t = 0; t < seconds; t += DT) {
        zombie.spawnT = Math.max(0, zombie.spawnT - DT)
        animator.update(DT, zombie, 0)
      }
    }

    // Standing still: it sways, on its feet.
    live(0.5)
    expect(head.position.y).toBeCloseTo(ON_ITS_FEET)
    expect(head.position.x).not.toBe(0)

    // Brought back within sight of the player: under the ground again, coming up.
    zombie.spawnT = zombie.spawnDuration
    live(0.5)
    expect(head.position.y).toBeLessThan(-0.5)

    live(ENEMY_TUNING.spawnTime)
    expect(head.position.y).toBeCloseTo(ON_ITS_FEET)
    expect(head.position.x).not.toBe(0)
  })
})
