import * as THREE from "three"
import type { ProjectileRecord } from "@/game/systems/combat/projectile-system"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"

/** Edge of the cube standing for a round in flight, in metres. */
const SIZE = 0.22
const COLOUR = 0x3f4434
/** Seconds a round takes to slide from the barrel onto its true path. */
const JOIN_SECONDS = 0.15
/** A round born farther than this did not come out of the held weapon. */
const JOIN_REACH = 2
/** The owner's grenade, a little larger than in the hand to be followed. */
const GRENADE_SCALE = 0.22
const GRENADE_SPIN = 9

/** Grenades and rockets in flight. */
export class ProjectileView implements LoadFailures {
  readonly group = new THREE.Group()
  loadError: unknown = null
  readonly #geometry = new THREE.BoxGeometry(SIZE, SIZE, SIZE)
  readonly #material = new THREE.MeshLambertMaterial({ color: COLOUR })
  readonly #cubes: THREE.Mesh[] = []
  #time = 0
  readonly #grenades: THREE.Object3D[] = []
  /** The owner's grenade, the model every one in flight is copied from; a cube until it comes. */
  #grenade: ModelInstance | null = null
  /** Filled by the game with the end of the held barrel. */
  readonly muzzle = new THREE.Vector3()
  readonly #offsets = new WeakMap<ProjectileRecord, THREE.Vector3 | null>()
  #disposed = false

  /** @param models The models of the game; without them every round is a cube. */
  constructor(models: ModelSource | null | undefined) {
    if (!models) return

    models.create(ASSET_IDS.GRENADE).then(
      (model) => {
        // Taken away while its model was on its way.
        if (this.#disposed) model.dispose()
        else this.#grenade = model
      },
      (error: unknown) => loadFailed(this, "the grenade in flight", error),
    )
  }

  #updateGrenades(rounds: readonly ProjectileRecord[], muzzle: THREE.Vector3 | null) {
    const model = this.#grenade?.object

    if (!model) return

    while (this.#grenades.length < rounds.length) {
      const copy = model.clone(true)
      copy.scale.setScalar(GRENADE_SCALE)
      this.#grenades.push(copy)
      this.group.add(copy)
    }

    this.#grenades.forEach((grenade, index) => {
      const round = rounds[index]
      grenade.visible = !!round

      if (!round) return

      grenade.position.set(round.x, round.y, round.z)
      this.#fromBarrel(round, muzzle, grenade.position)
      grenade.rotation.set(this.#time * GRENADE_SPIN, this.#time * 3, 0)
    })
  }

  update(dt: number, all: readonly ProjectileRecord[], muzzle: THREE.Vector3 | null = null) {
    this.#time += dt
    // The grenade keeps its cube until its model has arrived.
    const modelled = (round: ProjectileRecord) => round.weaponId === "grenade" && this.#grenade !== null
    this.#updateGrenades(all.filter(modelled), muzzle)
    const projectiles = all.filter((round) => !modelled(round))

    while (this.#cubes.length < projectiles.length) {
      const cube = new THREE.Mesh(this.#geometry, this.#material)
      this.#cubes.push(cube)
      this.group.add(cube)
    }

    this.#cubes.forEach((cube, index) => {
      const round = projectiles[index]
      cube.visible = !!round

      if (!round) return

      cube.position.set(round.x, round.y, round.z)
      this.#fromBarrel(round, muzzle, cube.position)
    })
  }

  // Only the drawing is moved: the gameplay path of the round stays.
  #fromBarrel(round: ProjectileRecord, muzzle: THREE.Vector3 | null, position: THREE.Vector3) {
    const age = round.maxLife - round.life
    let offset = this.#offsets.get(round)

    if (offset === undefined) {
      offset = null

      if (muzzle && !round.ghost && age >= 0 && age < JOIN_SECONDS) {
        const born = new THREE.Vector3(round.vx, round.vy, round.vz).multiplyScalar(-age).add(position)
        const gap = muzzle.clone().sub(born)
        if (gap.length() < JOIN_REACH) offset = gap
      }

      this.#offsets.set(round, offset)
    }

    if (offset && age < JOIN_SECONDS) {
      position.addScaledVector(offset, 1 - age / JOIN_SECONDS)
    }
  }

  dispose() {
    this.#disposed = true
    this.group.removeFromParent()
    this.#geometry.dispose()
    this.#material.dispose()
    this.#grenade?.dispose()
    this.#grenade = null
  }
}
