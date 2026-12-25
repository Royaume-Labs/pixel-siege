import * as THREE from 'three'
import type { ProjectileRecord } from '../systems/combat/projectile-system.ts'

/** Edge of the cube standing for a round in flight, in metres. */
const SIZE = 0.22
const COLOUR = 0x3f4434
/** A charge waiting for its signal blinks. */
const ARMED_COLOUR = 0xff4a2a
/** Rounds with a look of their own, by weapon id. */
const LOOKS: Readonly<Record<string, number>> = {
  'banana-launcher': 0xf5d327,
  'duck-launcher': 0xf2b21e,
  'water-balloon-launcher': 0x3aa0ff,
  'snowball-launcher': 0xf2f6fa,
}
const BLINK = 0.35
/** Span of a throwing star, and its turns per second in flight. */
const STAR = 0.44
const STAR_COLOUR = 0xb9c2cc
const STAR_SPIN = 4
/** Seconds a round takes to slide from the barrel onto its true path. */
const JOIN_SECONDS = 0.15
/** A round born farther than this did not come out of the held weapon. */
const JOIN_REACH = 2

/** Grenades, rockets and charges, which fly or wait in the world. */
export class ProjectileView {
  readonly group = new THREE.Group()
  readonly #geometry = new THREE.BoxGeometry(SIZE, SIZE, SIZE)
  readonly #materials = {
    plain: new THREE.MeshLambertMaterial({ color: COLOUR }),
    armed: new THREE.MeshBasicMaterial({ color: ARMED_COLOUR }),
  }
  readonly #looks = new Map(
    Object.entries(LOOKS).map(([id, color]) => [
      id,
      new THREE.MeshLambertMaterial({ color }),
    ]),
  )
  /** Two crossed bars, a blade seen from every side once it spins. */
  readonly #bar = new THREE.BoxGeometry(STAR, 0.05, 0.11)
  readonly #steel = new THREE.MeshLambertMaterial({ color: STAR_COLOUR })
  readonly #cubes: THREE.Mesh[] = []
  readonly #stars: THREE.Group[] = []
  #time = 0
  /** Filled by the game with the end of the held barrel. */
  readonly muzzle = new THREE.Vector3()
  readonly #offsets = new WeakMap<ProjectileRecord, THREE.Vector3 | null>()

  #star(): THREE.Group {
    const star = new THREE.Group()
    star.rotation.order = 'YXZ'
    for (const turn of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(this.#bar, this.#steel)
      bar.rotation.y = turn
      star.add(bar)
    }
    this.group.add(star)
    return star
  }

  #updateStars(rounds: readonly ProjectileRecord[]) {
    while (this.#stars.length < rounds.length) this.#stars.push(this.#star())
    this.#stars.forEach((star, index) => {
      const round = rounds[index]
      star.visible = !!round
      if (!round) return
      star.position.set(round.x, round.y, round.z)
      // Canted along its path, so that it shows from behind the thrower; it
      // stops turning once planted.
      const yaw = round.stuck?.yaw ?? Math.atan2(round.vx, round.vz)
      const spin = round.stuck ? 0 : this.#time * STAR_SPIN * Math.PI * 2
      star.rotation.set(spin, yaw, Math.PI / 3.5)
    })
  }

  update(
    dt: number,
    all: readonly ProjectileRecord[],
    muzzle: THREE.Vector3 | null = null,
  ) {
    this.#time += dt
    this.#updateStars(all.filter((round) => round.weaponId === 'shuriken'))
    const projectiles = all.filter((round) => round.weaponId !== 'shuriken')
    const lit = this.#time % (BLINK * 2) < BLINK
    while (this.#cubes.length < projectiles.length) {
      const cube = new THREE.Mesh(this.#geometry, this.#materials.plain)
      this.#cubes.push(cube)
      this.group.add(cube)
    }
    this.#cubes.forEach((cube, index) => {
      const round = projectiles[index]
      cube.visible = !!round
      if (!round) return
      cube.position.set(round.x, round.y, round.z)
      this.#fromBarrel(round, muzzle, cube.position)
      cube.material =
        round.remote && round.stuck && lit
          ? this.#materials.armed
          : (this.#looks.get(round.weaponId ?? '') ?? this.#materials.plain)
    })
  }

  // Only the drawing is moved: the gameplay path of the round stays.
  #fromBarrel(
    round: ProjectileRecord,
    muzzle: THREE.Vector3 | null,
    position: THREE.Vector3,
  ) {
    const age = round.maxLife - round.life
    let offset = this.#offsets.get(round)
    if (offset === undefined) {
      offset = null
      if (
        muzzle &&
        !round.ghost &&
        !round.stuck &&
        age >= 0 &&
        age < JOIN_SECONDS
      ) {
        const born = new THREE.Vector3(round.vx, round.vy, round.vz)
          .multiplyScalar(-age)
          .add(position)
        const gap = muzzle.clone().sub(born)
        if (gap.length() < JOIN_REACH) offset = gap
      }
      this.#offsets.set(round, offset)
    }
    if (offset && age < JOIN_SECONDS && !round.stuck) {
      position.addScaledVector(offset, 1 - age / JOIN_SECONDS)
    }
  }

  dispose() {
    this.group.removeFromParent()
    this.#geometry.dispose()
    this.#bar.dispose()
    this.#steel.dispose()
    for (const material of [
      ...Object.values(this.#materials),
      ...this.#looks.values(),
    ]) {
      material.dispose()
    }
  }
}
