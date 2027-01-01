/*
 * What the laser and the tactical light show in a run: a thin beam from the
 * device on a weapon to where its shot would land, from a standstill alone
 * as a real laser's does, and a cone of light in front of a lamp. A beam and
 * a cone a weapon shown, made once with the view and moved from frame to
 * frame, never made nor dropped in the loop; one light, for the lamp of the
 * player's own weapon, made with the scene and switched by its intensity
 * alone, for a light added or removed recompiles every shader. Nothing shows
 * without the attachment mounted.
 */
import * as THREE from "three"

import { MAX_PLAYERS } from "@/game/net/protocol"
import type { EnemyHit, RayHit } from "@/game/world/collision/collision-queries"
import type { World } from "@/game/world/world"
import { aimDirection } from "@/game/weapons/capabilities/deliveries"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { EnemyView } from "@/game/weapons/types"

/** The laser as drawn: its colour, the width of its beam, how far it seeks what it lands on. */
const LASER = Object.freeze({ colour: 0xff2a2a, width: 0.014, range: 90 })
/** The lamp as drawn: its colour, how far its cone reaches, how wide it opens, how hard it lights. */
const LAMP = Object.freeze({ colour: 0xfff1d6, reach: 18, spread: 0.36, candela: 260 })
/** The glow at the end of a beam, where the shot would land. */
const DOT = 0.035

/** What the holder of a weapon does, as the line of a laser reads it. */
export interface HolderState {
  /** Walks, runs, sprints or strafes: a movement key held. */
  moving: boolean
  /** Off the ground: a jump, a fall. */
  airborne: boolean
  /** Aims down the sights. */
  aiming: boolean
}

/**
 * Whether the line of a laser shows, as a real one does: from a standstill
 * alone, aiming or not. It goes off as soon as its holder walks, runs,
 * strafes or jumps, and comes back when they stand again.
 */
export const laserShown = ({ moving, airborne }: HolderState) => !moving && !airborne

/** A weapon shown in the run, with who holds it: what is mounted on it, where its devices stand, where its shot would land, and what its holder does. */
export interface WeaponAim extends HolderState {
  /** Where its holder looks from, and how: the ray of the shot starts there. */
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  attachments: AttachmentLoadout
  /** World position of a part of the weapon as drawn, `laser` or `lamp`; `null` when it is not shown. */
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null
}

/** What the view asks of the world: where a ray meets a wall, the ground or a zombie, written into a result of the view's. */
export type AimWorld = Pick<World, "rayWorld" | "rayEnemies">

const glow = (colour: number, opacity: number, double = false) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: double ? THREE.DoubleSide : THREE.FrontSide,
    fog: false,
    toneMapped: false,
  })

/** A cone of light a unit long and a unit wide at its end, its point at the origin, opening towards +Z: `lookAt` turns +Z to its target. */
const coneGeometry = () => {
  const geometry = new THREE.ConeGeometry(1, 1, 12, 1, true)
  geometry.translate(0, -0.5, 0)
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

const noDraw = () => 0

export class AttachmentEffectsView {
  readonly group = new THREE.Group()
  readonly #light = new THREE.SpotLight(LAMP.colour, 0, LAMP.reach, LAMP.spread, 0.55, 1.4)
  readonly #target = new THREE.Object3D()
  readonly #beams: THREE.Mesh[] = []
  readonly #dots: THREE.Mesh[] = []
  readonly #cones: THREE.Mesh[] = []
  readonly #geometries: THREE.BufferGeometry[]
  readonly #materials: THREE.Material[]
  readonly #from = new THREE.Vector3()
  readonly #land = new THREE.Vector3()
  readonly #far = new THREE.Vector3()
  readonly #dir = { x: 0, y: 0, z: 0 }
  readonly #wall: RayHit = { t: 0, col: null, ground: false }
  readonly #enemy: EnemyHit = { t: 0, e: null as unknown as EnemyView }

  constructor(capacity = MAX_PLAYERS) {
    this.group.name = "attachment-effects"
    const bar = new THREE.BoxGeometry(1, 1, 1)
    const cone = coneGeometry()
    const beam = glow(LASER.colour, 0.85)
    const haze = glow(LAMP.colour, 0.07, true)
    this.#geometries = [bar, cone]
    this.#materials = [beam, haze]

    for (let at = 0; at < capacity; at++) {
      const line = new THREE.Mesh(bar, beam)
      const dot = new THREE.Mesh(bar, beam)
      const lamp = new THREE.Mesh(cone, haze)
      for (const mesh of [line, dot, lamp]) {
        mesh.visible = false
        mesh.frustumCulled = false
        this.group.add(mesh)
      }
      this.#beams.push(line)
      this.#dots.push(dot)
      this.#cones.push(lamp)
    }

    this.#light.target = this.#target
    this.group.add(this.#light, this.#target)
  }

  /**
   * Draws the devices of the `count` first weapons shown. The lamp of the
   * one at `own` lights the scene, none when no weapon is the player's;
   * the others show their cone alone.
   */
  update(weapons: readonly WeaponAim[], count: number, own: number, world: AimWorld | null, enemies: readonly EnemyView[]) {
    this.#light.intensity = 0

    for (let at = 0; at < this.#beams.length; at++) {
      const weapon = at < count ? weapons[at]! : null
      if (!weapon || !this.#draw(weapon, at, at === own, world, enemies)) {
        this.#beams[at]!.visible = this.#dots[at]!.visible = this.#cones[at]!.visible = false
      }
    }
  }

  /** @returns Whether the weapon shows a device; false leaves all of its own hidden. */
  #draw(weapon: WeaponAim, at: number, own: boolean, world: AimWorld | null, enemies: readonly EnemyView[]): boolean {
    // The laser shows its line from a standstill alone: a holder who moves shows none, and casts no ray for it.
    const laser = weapon.attachments.side === "laser" && laserShown(weapon) ? weapon.locate("laser", this.#from) : null
    const lamp = weapon.attachments.side === "tactical-light" ? weapon.locate("lamp", this.#from) : null
    if (!laser && !lamp) return false

    const land = this.#landing(weapon, world, enemies)
    const length = this.#from.distanceTo(land)

    if (own && lamp) {
      this.#light.position.copy(this.#from)
      this.#target.position.copy(land)
      this.#light.intensity = LAMP.candela
    }

    // The line that goes off takes what it showed the frame before with it: a lamp shown with it leaves its own.
    const line = this.#beams[at]!
    const dot = this.#dots[at]!
    line.visible = dot.visible = laser !== null

    if (laser) {
      line.position.copy(this.#from).add(land).multiplyScalar(0.5)
      line.lookAt(land)
      line.scale.set(LASER.width, LASER.width, length)
      dot.position.copy(land)
      dot.scale.setScalar(DOT)
    }

    if (lamp) {
      // The cone stops where the light would: at the wall or the ground the aim meets, its reach at the most.
      const cone = this.#cones[at]!
      cone.position.copy(this.#from)
      cone.lookAt(this.#far.copy(land))
      const reach = Math.min(LAMP.reach, length)
      cone.scale.set(LAMP.spread * reach, LAMP.spread * reach, reach)
      cone.visible = true
    }

    return true
  }

  /** Where the shot of `weapon` lands, in `#land`: the nearest of what its aim meets, the wall, the ground or a zombie, or as far as the laser seeks. */
  #landing(weapon: WeaponAim, world: AimWorld | null, enemies: readonly EnemyView[]) {
    const { x, y, z, yaw, pitch } = weapon
    const { x: dx, y: dy, z: dz } = aimDirection(yaw, pitch, 0, noDraw, this.#dir)
    let at: number = LASER.range

    if (world) {
      const wall = world.rayWorld(x, y, z, dx, dy, dz, LASER.range, null, this.#wall)
      const enemy = world.rayEnemies(enemies, x, y, z, dx, dy, dz, wall ? wall.t : LASER.range, null, this.#enemy)
      at = enemy ? enemy.t : wall ? wall.t : LASER.range
    }

    return this.#land.set(x + dx * at, y + dy * at, z + dz * at)
  }

  dispose() {
    this.group.removeFromParent()
    this.#light.dispose()

    for (const owned of [...this.#geometries, ...this.#materials]) owned.dispose()
  }
}
