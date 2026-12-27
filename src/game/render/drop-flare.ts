/* The flare that marks where to land: its smoke and its glow. */
import * as THREE from 'three'
import type { Point } from '@/game/systems/drop/drop-system'
import { SOLDIER_SCALE } from '@/game/render/drop-rigs'

const SMOKE = 36

/** A round soft puff: a bare sprite is a square. */
function puffMap(): THREE.Texture | null {
  if (typeof document === 'undefined') return null

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')

  if (!context) return null

  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0.35, '#fff')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  const map = new THREE.CanvasTexture(canvas)
  return map
}

export class DropFlare {
  readonly group = new THREE.Group()
  readonly #flare: THREE.Object3D
  readonly #zone: Point
  readonly #glow = new THREE.PointLight(0xff5a2a, 18, 60, 1.4)
  readonly #smoke: THREE.Sprite[] = []
  readonly #material = new THREE.SpriteMaterial({ map: puffMap(), color: 0xd8583a, transparent: true, opacity: 0.3, depthWrite: false })

  constructor(flare: THREE.Object3D, zone: Point) {
    this.#flare = flare
    this.#zone = zone
    flare.scale.setScalar(SOLDIER_SCALE * 3)
    flare.position.set(zone.x, zone.y, zone.z)
    this.#glow.position.set(zone.x, zone.y + 2.5, zone.z)
    this.group.add(flare, this.#glow)

    for (let i = 0; i < SMOKE; i++) this.#smoke.push(new THREE.Sprite(this.#material))

    this.group.add(...this.#smoke)
  }

  update(lit: boolean, clock: number) {
    this.#flare.visible = this.#glow.visible = lit
    const zone = this.#zone
    this.#smoke.forEach((puff, index) => {
      puff.visible = lit
      const age = (clock * 0.18 + index / SMOKE) % 1
      const size = 1 + age * 7
      puff.scale.set(size, size, 1)
      puff.position.set(zone.x + Math.sin(index * 2.4) * age * 3 + age * age * 9, zone.y + 0.8 + age * 26, zone.z + Math.cos(index * 1.7) * age * 3)
    })
    this.#glow.intensity = 18 + Math.sin(clock * 23) * 6
  }

  /** The flare itself stays, to light the ground. */
  clear() {
    for (const puff of this.#smoke) puff.visible = false
  }

  dispose() {
    this.#material.map?.dispose()
    this.#material.dispose()
  }
}
