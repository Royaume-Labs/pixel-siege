/*
 * The name and health of a teammate, over their head. Drawn at the same size at
 * any distance and through walls, so the squad can always be found.
 */
import * as THREE from 'three'

const WIDTH = 256
const HEIGHT = 72
/** Share of the health under which the bar turns red. */
const LOW = 0.35
/** Above the feet, clear of the helmet. */
export const TAG_HEIGHT = 2.15

export class PlayerTag {
  readonly sprite: THREE.Sprite
  readonly #name: string
  readonly #canvas = document.createElement('canvas')
  readonly #map = new THREE.CanvasTexture(this.#canvas)
  #drawn = -1

  constructor(name: string) {
    this.#name = name
    this.#canvas.width = WIDTH
    this.#canvas.height = HEIGHT
    this.#map.colorSpace = THREE.SRGBColorSpace
    this.sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.#map,
        depthTest: false,
        fog: false,
        sizeAttenuation: false,
      }),
    )
    this.sprite.renderOrder = 12
    this.sprite.center.set(0.5, 0)
    this.sprite.scale.set(0.16, (0.16 * HEIGHT) / WIDTH, 1)
  }

  /** Redraws the bar when the health has changed. */
  update(share: number) {
    const filled = Math.round(Math.min(1, Math.max(0, share)) * 100)
    if (filled === this.#drawn) return
    this.#drawn = filled
    const context = this.#canvas.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, WIDTH, HEIGHT)
    context.font = 'bold 34px "Barlow Condensed", sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineWidth = 6
    context.strokeStyle = '#000'
    context.fillStyle = '#fff'
    context.strokeText(this.#name, WIDTH / 2, 24)
    context.fillText(this.#name, WIDTH / 2, 24)
    context.fillStyle = '#000'
    context.fillRect(38, 48, 180, 18)
    context.fillStyle = filled <= LOW * 100 ? '#e0483a' : '#5fc46a'
    context.fillRect(42, 52, (172 * filled) / 100, 10)
    this.#map.needsUpdate = true
  }

  dispose() {
    this.sprite.removeFromParent()
    this.#map.dispose()
    this.sprite.material.dispose()
  }
}
