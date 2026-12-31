import { describe, expect, it } from "vitest"
import * as THREE from "three"
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ZombieAnimator, type ZombieSource } from "@/game/render/zombie-animator"

const DT = 0.05
const ON_ITS_FEET = 1.6
/** Frames the fade of a clip takes, at `DT`. */
const FADE_FRAMES = 3

/** A body with a head, and clips: the head rises out of the ground, sways, or is struck down. */
const body = () => {
  const model = new THREE.Group()
  const head = new THREE.Object3D()
  head.name = "head"
  head.position.y = ON_ITS_FEET
  model.add(head)
  const track = (property: string, from: number, to: number, duration: number) =>
    new THREE.NumberKeyframeTrack(`${head.uuid}.${property}`, [0, duration], [from, to])
  const emerge = new THREE.AnimationClip("emerge_from_ground", 1.8, [track("position[y]", -2, ON_ITS_FEET, 1.8)])
  const idle = new THREE.AnimationClip("idle_breathe", 1.8, [track("position[x]", -0.1, 0.1, 1.8)])
  const attack = new THREE.AnimationClip("attack_claw_right", 1.15, [track("position[x]", -0.1, 0.4, 1.15)])
  const death = new THREE.AnimationClip("death_backward", 1, [track("position[y]", ON_ITS_FEET, 0.2, 1)])

  return {
    head,
    attack,
    clips: [emerge, idle, attack, death],
  }
}

/** A zombie on its feet, swaying: its idle clip has faded in. */
const standing = () => {
  const { head, attack, clips } = body()
  const zombie: ZombieSource = { id: 0, hp: 100, spawnT: 0, spawnDuration: ENEMY_TUNING.spawnTime }
  const animator = new ZombieAnimator(head.parent!, clips, ZOMBIES["zombie-standard"], zombie)

  for (let frame = 0; frame < FADE_FRAMES + 3; frame += 1) animator.update(DT, zombie, 0)

  return { head, attack, zombie, animator }
}

describe("ZombieAnimator", () => {
  it("digs out of the ground at its spawn, then stands", () => {
    const { head, clips } = body()
    const zombie: ZombieSource = { id: 0, hp: 100, spawnT: ENEMY_TUNING.spawnTime, spawnDuration: ENEMY_TUNING.spawnTime }
    const animator = new ZombieAnimator(head.parent!, clips, ZOMBIES["zombie-standard"], zombie)

    animator.update(0.5, zombie, 0)
    expect(head.position.y).toBeLessThan(0)

    for (let t = 0; t < ENEMY_TUNING.spawnTime; t += DT) animator.update(DT, zombie, 0)

    expect(head.position.y).toBeCloseTo(ON_ITS_FEET)
  })

  it("digs out again when its spawn time rises", () => {
    const { head, clips } = body()
    const zombie: ZombieSource = { id: 0, hp: 100, spawnT: 0, spawnDuration: ENEMY_TUNING.spawnTime }
    const animator = new ZombieAnimator(head.parent!, clips, ZOMBIES["zombie-standard"], zombie)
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

  it("keeps the speed of its clips when it follows every other frame", () => {
    const every = standing()
    const other = standing()
    const step = (follow: boolean) => {
      every.animator.update(DT, every.zombie, 0)
      other.animator.update(DT, other.zombie, 0, follow)
    }

    // The frame it does not follow, the pose holds.
    const held = other.head.position.x
    step(false)
    expect(other.head.position.x).toBe(held)

    // The frame after, it is paid the time skipped: it sways where one that never skipped does.
    step(true)
    expect(other.animator.mixer.time).toBeCloseTo(every.animator.mixer.time, 10)
    expect(other.head.position.x).toBeCloseTo(every.head.position.x, 6)
  })

  it("follows the frame a clip starts, from its first frame, whatever the cadence", () => {
    const { animator, zombie, attack } = standing()

    // Three frames skipped, then a blow: the blow does not start three frames in.
    const before = animator.mixer.time

    for (let frame = 0; frame < 3; frame += 1) animator.update(DT, zombie, 0, false)

    zombie.attackSeq = 1
    zombie.attackName = "attack_claw_right"
    animator.update(DT, zombie, 0, false)
    expect(animator.mixer.existingAction(attack)!.time).toBeCloseTo(DT, 10)
    expect(animator.mixer.time).toBeCloseTo(before + DT, 10)
  })

  it("shows the death at once, never the rest pose the stopped clips fall back on", () => {
    const { animator, head } = standing()

    animator.die()
    animator.tick(DT, false)
    expect(head.position.y).toBeCloseTo(ON_ITS_FEET - 1.4 * DT, 6)
    expect(animator.corpseTime).toBe(1.5)

    // A corpse follows at the cadence too: two frames held, the third paid the three since.
    const first = head.position.y
    animator.tick(DT, false)
    animator.tick(DT, false)
    expect(head.position.y).toBe(first)

    animator.tick(DT, true)
    expect(head.position.y).toBeCloseTo(ON_ITS_FEET - 1.4 * 4 * DT, 6)
  })
})
