/*
 * What the zombies and the king throw: bolts, jets and shock waves, timed to
 * land with the blow. Only a picture, read off the enemies, so that the host
 * and the guests see the same without anything more being sent.
 */
import * as THREE from "three"

import { blowColour, blowKind } from "@/game/data/zombies/blow-kind"
import type { ZombieSpec } from "@/game/data/zombies/zombie-spec"
import { ParticlePool } from "@/game/render/particle-pool"

export interface Thrower {
  position: {
    x: number
    y: number
    z: number
  }
  yaw: number
  attackSeq?: number
  attackName?: string
  radius?: number
  height?: number
  definition?: object
}

/** Seconds a bolt is in the air before the blow lands. */
const FLIGHT = 0.3
/** Seconds a jet pours. */
const POUR = 0.45
/** Metres past the body a blow is seen to go. */
const PAST = 1.5

interface Shot {
  kind: "bolt" | "jet" | "wave"
  /** Seconds before it starts, then seconds it still lasts. */
  wait: number
  left: number
  from: THREE.Vector3
  to: THREE.Vector3
  colour: number
}

/** A shot not thrown yet, its ends blank. */
const blankShot = (): Shot => ({ kind: "bolt", wait: 0, left: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), colour: 0 })

export class ZombieShotsView {
  readonly group = new THREE.Group()
  readonly #particles = new ParticlePool({ capacity: 900, size: 0.22 })
  readonly #seen = new WeakMap<Thrower, number>()
  readonly #shots: Shot[] = []
  /** The shots that landed, to be thrown again: a blow allocates nothing. */
  readonly #landed: Shot[] = []
  /** Both ends of the blow being watched, copied into each of its shots. */
  readonly #from = new THREE.Vector3()
  readonly #to = new THREE.Vector3()

  constructor() {
    this.group.name = "zombie-shots"
    this.group.add(this.#particles.points)
  }

  /** Shots waiting or in the air. */
  get count() {
    return this.#shots.length
  }

  update(dt: number, enemies: readonly Thrower[]) {
    for (const enemy of enemies) this.#watch(enemy)

    for (let i = this.#shots.length - 1; i >= 0; i--) {
      const shot = this.#shots[i]!

      if (this.#fly(shot, dt)) {
        this.#shots.splice(i, 1)
        this.#landed.push(shot)
      }
    }

    this.#particles.update(dt)
  }

  dispose() {
    this.group.removeFromParent()
    this.#particles.dispose()
  }

  #watch(enemy: Thrower) {
    const seq = enemy.attackSeq ?? 0
    const before = this.#seen.get(enemy)
    this.#seen.set(enemy, seq)
    // Nothing of what was thrown before it was first seen.
    if (before === undefined || seq <= before || !enemy.attackName) return

    const spec = enemy.definition as ZombieSpec | undefined
    const clip = enemy.attackName
    const attack = spec?.attacks.find((each) => each.clip === clip)
    const kind = attack && blowKind(spec!, clip)

    if (!attack || !kind) return

    const { x, y, z } = enemy.position
    const height = enemy.height ?? spec!.height
    const radius = enemy.radius ?? spec!.radius
    const far = radius + attack.reach + PAST
    this.#from.set(x, y + (kind === "wave" ? 0.2 : height * 0.65), z)
    this.#to.set(x - Math.sin(enemy.yaw) * far, y + (kind === "wave" ? 0.2 : 1.2), z - Math.cos(enemy.yaw) * far)
    const colour = blowColour(clip, spec!.eye)
    const lasts = kind === "bolt" ? FLIGHT : kind === "jet" ? POUR : 0.35

    // A blow that lands several times gets a shot for each.
    if (attack.hits) {
      for (const at of attack.hits) this.#throw(kind, lasts, at, colour)
    } else this.#throw(kind, lasts, attack.hitAt, colour)
  }

  #throw(kind: Shot["kind"], lasts: number, lands: number, colour: number) {
    const shot = this.#landed.pop() ?? blankShot()
    shot.kind = kind
    shot.wait = Math.max(0, lands - (kind === "wave" ? 0 : lasts))
    shot.left = lasts
    shot.from.copy(this.#from)
    shot.to.copy(this.#to)
    shot.colour = colour
    this.#shots.push(shot)
  }

  /** Whether the shot is over. */
  #fly(shot: Shot, dt: number) {
    if (shot.wait > 0) {
      shot.wait -= dt
      return false
    }

    const { kind, from, to, colour } = shot
    const particles = this.#particles
    shot.left -= dt

    if (kind === "wave") {
      // A ring of earth running outwards, once.
      const reach = from.distanceTo(to)

      for (let k = 0; k < 40; k++) {
        const angle = (k / 40) * Math.PI * 2
        const speed = reach * 2.2
        particles.spawn(from.x, from.y, from.z, Math.cos(angle) * speed, 1.5, Math.sin(angle) * speed, 0.45, colour, 6, 0.5)
      }

      return true
    }
    if (kind === "jet") {
      const speed = 2.4
      const { random } = particles

      for (let k = 0; k < 4; k++) {
        particles.spawn(
          from.x,
          from.y,
          from.z,
          (to.x - from.x) * speed + (random() - 0.5) * 1.6,
          (to.y - from.y) * speed + (random() - 0.5) * 1.6,
          (to.z - from.z) * speed + (random() - 0.5) * 1.6,
          0.4,
          colour,
          2,
          1,
        )
      }

      return shot.left <= 0
    }

    const share = 1 - Math.max(0, shot.left) / FLIGHT
    const x = from.x + (to.x - from.x) * share
    const y = from.y + (to.y - from.y) * share + Math.sin(share * Math.PI) * 0.6
    const z = from.z + (to.z - from.z) * share
    particles.burst(x, y, z, 6, colour, 0.6, 0.18, 0)

    if (shot.left > 0) return false

    particles.burst(x, y, z, 26, colour, 3.5, 0.45)
    return true
  }
}
