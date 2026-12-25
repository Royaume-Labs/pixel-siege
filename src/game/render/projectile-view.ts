import * as THREE from 'three'
import type { ProjectileRecord } from '../systems/combat/projectile-system.ts'

/** Edge of the cube standing for a round in flight, in metres. */
const SIZE = 0.22
const COLOUR = 0x3f4434
const BOUNCING_COLOUR = 0xf2cf2e
/** A charge waiting for its signal blinks. */
const ARMED_COLOUR = 0xff4a2a
const BLINK = 0.35

/** Grenades, rockets and charges, which fly or wait in the world. */
export class ProjectileView {
  readonly group = new THREE.Group()
  readonly #geometry = new THREE.BoxGeometry(SIZE, SIZE, SIZE)
  readonly #materials = {
    plain: new THREE.MeshLambertMaterial({ color: COLOUR }),
    bouncing: new THREE.MeshLambertMaterial({ color: BOUNCING_COLOUR }),
    armed: new THREE.MeshBasicMaterial({ color: ARMED_COLOUR }),
  }
  readonly #cubes: THREE.Mesh[] = []
  #time = 0

  update(dt: number, projectiles: readonly ProjectileRecord[]) {
    this.#time += dt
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
      cube.material =
        round.remote && round.stuck && lit
          ? this.#materials.armed
          : round.bounces === undefined
            ? this.#materials.plain
            : this.#materials.bouncing
    })
  }

  dispose() {
    this.group.removeFromParent()
    this.#geometry.dispose()
    Object.values(this.#materials).forEach((material) => material.dispose())
  }
}
