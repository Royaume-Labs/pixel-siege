/*
 * The storm the beacon raises: a column of light from its rod up to the sky,
 * a halo where it lands, and the lightning that brings the first zombies
 * down. Purely visual: it follows the clock of the wave, and tells the run
 * when the lightning lands.
 */
import * as THREE from "three"
import { STATIONS } from "@/game/data/stations"
import { WAVES } from "@/game/data/waves"
import { ramp } from "@/game/render/spawn-effects"
import type { Storm } from "@/game/systems/progression/progression-system"

/** Metres of light above the rod: past the clouds, short of the sky dome. */
const HEIGHT = 230
/** Seconds the beam takes to reach the sky: the lightning lands as it does. */
const RISE = WAVES.callStrikeDelay
/** Seconds a bolt stays, flickering. */
const BOLT = 0.3
/** Seconds the light takes to go once the lightning landed. */
const FADE = 1.8
/** Where the bolts come from, in metres up. */
const CLOUD = 110
/** Pieces of a bolt, and its width in metres. */
const SEGMENTS = 7
const WIDTH = 0.22
/** Metres a bolt wanders sideways, at most, up in the clouds. */
const WANDER = 3
/** Bolts kept ready: the strikes of a call, and room for one more. */
const BOLTS = WAVES.callStrikes + 2

const COLOURS = { halo: 0x9fdcff, core: 0xffffff, bolt: 0xeaf8ff }
const UP = new THREE.Vector3(0, 1, 0)

/** A soft round glow: a bare sprite is a square. */
const glowMap = (): THREE.Texture | null => {
  if (typeof document === "undefined") return null

  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const context = canvas.getContext("2d")

  if (!context) return null

  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0.25, "#fff")
  fade.addColorStop(1, "rgba(255,255,255,0)")
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

export interface StormViewOptions {
  /** Ground height under a spot, to set the lightning and its flash on it. */
  heightAt: (x: number, z: number) => number
  /** The lightning landed at these spots. */
  onStrike?: (
    strikes: readonly {
      x: number
      z: number
    }[],
  ) => void
}

export class StormView {
  readonly group = new THREE.Group()
  readonly #heightAt: StormViewOptions["heightAt"]
  readonly #beams: THREE.Mesh[] = []
  readonly #beamPaints: THREE.MeshBasicMaterial[] = []
  readonly #halo: THREE.Mesh
  readonly #haloPaint: THREE.MeshBasicMaterial
  readonly #glow: THREE.Sprite | null = null
  readonly #glowPaint: THREE.SpriteMaterial | null = null
  readonly #bolts: THREE.Mesh[][] = []
  readonly #flashes: THREE.Mesh[] = []
  readonly #flashPaints: THREE.MeshBasicMaterial[] = []
  readonly #columns: THREE.Mesh[] = []
  readonly #strikes: {
    x: number
    z: number
  }[] = []
  readonly #onStrike: StormViewOptions["onStrike"]
  /** Where the light rises from, in the group's place. */
  readonly #at = new THREE.Vector3()
  readonly #from = new THREE.Vector3()
  readonly #to = new THREE.Vector3()
  readonly #direction = new THREE.Vector3()
  #age = 0
  #count = 0
  #struck = false
  #active = false

  constructor({ heightAt, onStrike }: StormViewOptions) {
    this.#heightAt = heightAt
    this.#onStrike = onStrike
    this.group.name = "storm"
    const paint = (color: number, opacity: number) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })

    const core = new THREE.CylinderGeometry(0.16, 0.16, 1, 6, 1, true)
    const halo = new THREE.CylinderGeometry(0.55, 0.55, 1, 8, 1, true)

    for (const [geometry, color, opacity] of [
      [core, COLOURS.core, 0.9],
      [halo, COLOURS.halo, 0.35],
    ] as const) {
      const material = paint(color, opacity)
      const beam = new THREE.Mesh(geometry, material)
      beam.visible = false
      beam.frustumCulled = false
      this.group.add(beam)
      this.#beams.push(beam)
      this.#beamPaints.push(material)
    }

    this.#haloPaint = paint(COLOURS.halo, 0.7)
    this.#halo = new THREE.Mesh(new THREE.CircleGeometry(1, 24), this.#haloPaint)
    this.#halo.rotation.x = -Math.PI / 2
    this.#halo.visible = false
    this.group.add(this.#halo)

    const map = glowMap()

    if (map) {
      this.#glowPaint = new THREE.SpriteMaterial({
        map,
        color: COLOURS.halo,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
      this.#glow = new THREE.Sprite(this.#glowPaint)
      this.#glow.visible = false
      this.group.add(this.#glow)
    }

    const box = new THREE.BoxGeometry(1, 1, 1)
    const disc = new THREE.CircleGeometry(1, 20)
    const column = new THREE.CylinderGeometry(0.5, 0.9, 1, 8, 1, true)
    const boltPaint = paint(COLOURS.bolt, 1)

    for (let i = 0; i < BOLTS; i++) {
      const pieces: THREE.Mesh[] = []

      for (let s = 0; s < SEGMENTS; s++) {
        const piece = new THREE.Mesh(box, boltPaint)
        piece.visible = false
        piece.frustumCulled = false
        this.group.add(piece)
        pieces.push(piece)
      }

      this.#bolts.push(pieces)

      const flashPaint = paint(COLOURS.bolt, 0)
      const flash = new THREE.Mesh(disc, flashPaint)
      flash.rotation.x = -Math.PI / 2
      flash.visible = false
      this.group.add(flash)
      this.#flashes.push(flash)
      this.#flashPaints.push(flashPaint)

      const pillar = new THREE.Mesh(column, boltPaint)
      pillar.visible = false
      pillar.frustumCulled = false
      this.group.add(pillar)
      this.#columns.push(pillar)
      this.#strikes.push({ x: 0, z: 0 })
    }
  }

  /** The beacon at `storm.at` calls the wave: its light rises now. */
  play(storm: Storm) {
    this.#at.set(storm.at.x, storm.at.y, storm.at.z)
    this.group.position.copy(this.#at)
    this.#count = Math.min(storm.strikes.length, BOLTS)
    this.#age = 0
    this.#struck = false
    this.#active = true

    for (let i = 0; i < BOLTS; i++) {
      const struck = i < this.#count
      const strike = this.#strikes[i]!
      const pieces = this.#bolts[i]!

      for (const piece of pieces) piece.visible = false

      this.#flashes[i]!.visible = this.#columns[i]!.visible = false

      if (!struck) continue

      strike.x = storm.strikes[i]!.x
      strike.z = storm.strikes[i]!.z
      const ground = this.#heightAt(strike.x, strike.z)
      // A bolt wanders in the clouds and comes straight down to its spot.
      this.#from.set(strike.x + (Math.random() - 0.5) * WANDER * 2, ground + CLOUD, strike.z + (Math.random() - 0.5) * WANDER * 2)

      for (let s = 0; s < SEGMENTS; s++) {
        const left = 1 - s / SEGMENTS
        const piece = pieces[s]!
        this.#to.set(
          strike.x + (Math.random() - 0.5) * WANDER * 2 * left,
          ground + (CLOUD * (s + 1)) / SEGMENTS,
          strike.z + (Math.random() - 0.5) * WANDER * 2 * left,
        )
        // The last piece ends on the ground, where the zombie comes up.
        if (s === SEGMENTS - 1) this.#to.set(strike.x, ground, strike.z)
        this.#direction.subVectors(this.#to, this.#from)
        piece.position.addVectors(this.#from, this.#to).multiplyScalar(0.5).sub(this.#at)
        piece.scale.set(WIDTH, this.#direction.length(), WIDTH)
        piece.quaternion.setFromUnitVectors(UP, this.#direction.normalize())
        this.#from.copy(this.#to)
      }

      this.#flashes[i]!.position.set(strike.x - this.#at.x, ground - this.#at.y + 0.04, strike.z - this.#at.z)
      this.#columns[i]!.position.set(strike.x - this.#at.x, ground - this.#at.y + 3, strike.z - this.#at.z)
      this.#columns[i]!.scale.set(1, 6, 1)
    }
  }

  update(dt: number) {
    if (!this.#active) return

    this.#age += dt
    const age = this.#age
    const risen = Math.min(age, RISE)
    const share = ramp(risen, 0, RISE)
    const gone = ramp(age, RISE, RISE + FADE)
    // The light comes out of the rod, and leaves it as it goes.
    const column = (HEIGHT - STATIONS.beacon.height) * share * (1 - gone * 0.3)

    for (const beam of this.#beams) {
      beam.visible = gone < 1 && column > 0
      beam.scale.set(1 - gone * 0.6, column, 1 - gone * 0.6)
      beam.position.y = STATIONS.beacon.height + column / 2
    }
    // The light breathes as it stands, then thins out.
    const breathe = 0.75 + 0.25 * Math.sin(age * 9)
    this.#beamPaints[0]!.opacity = 0.9 * (1 - gone) * breathe
    this.#beamPaints[1]!.opacity = 0.35 * (1 - gone) * breathe

    this.#halo.visible = share < 1
    this.#halo.scale.setScalar(0.6 + 4 * share)
    this.#haloPaint.opacity = 0.7 * (1 - share)

    if (this.#glow && this.#glowPaint) {
      // The halo in the sky, where the column ends.
      this.#glow.visible = gone < 1
      this.#glow.position.y = STATIONS.beacon.height + column
      const size = 14 + 10 * share
      this.#glow.scale.set(size, size, 1)
      this.#glowPaint.opacity = 0.9 * ramp(risen, RISE * 0.6, RISE) * (1 - gone)
    }

    if (age >= RISE && !this.#struck) {
      this.#struck = true
      this.#onStrike?.(this.#strikes.slice(0, this.#count))
    }

    const since = age - RISE
    const flashing = since >= 0 && since < BOLT
    // Lightning flickers: on, off, on again.
    const lit = flashing && Math.sin(since * 110) > -0.5

    for (let i = 0; i < this.#count; i++) {
      for (const piece of this.#bolts[i]!) piece.visible = lit

      const flash = this.#flashes[i]!
      const ground = since >= 0 && since < 0.6
      flash.visible = ground

      if (ground) {
        flash.scale.setScalar(1 + 6 * ramp(since, 0, 0.6))
        this.#flashPaints[i]!.opacity = 0.9 * (1 - ramp(since, 0, 0.6))
      }

      const column = this.#columns[i]!
      column.visible = ground && since < 0.35
    }

    if (age >= RISE + FADE) {
      this.#active = false

      for (const beam of this.#beams) beam.visible = false

      if (this.#glow) this.#glow.visible = false
    }
  }

  dispose() {
    this.group.removeFromParent()
    this.group.traverse((node) => {
      const mesh = node as THREE.Mesh

      if (mesh.isMesh || (node as THREE.Sprite).isSprite) {
        mesh.geometry?.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
    })
    this.#glowPaint?.map?.dispose()
  }
}
