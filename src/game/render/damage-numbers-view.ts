/*
 * The points of health a hit takes, floating up from the monster struck.
 */
import * as THREE from 'three'

/** Numbers on screen at once; the oldest makes room. */
const POOL = 40
const LIFE = 0.8
const RISE = 1.4
const SIZE = 0.75
/** Damage from which a number is drawn as a heavy hit. */
export const HEAVY_HIT = 50

/** Draws the text of a number; browsers paint a canvas. */
export type NumberPainter = (text: string, heavy: boolean) => THREE.Texture

const paint: NumberPainter = (text, heavy) => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const context = canvas.getContext('2d')!
  context.font = `bold ${heavy ? 52 : 42}px monospace`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineWidth = 8
  context.strokeStyle = '#1a0d0a'
  context.fillStyle = heavy ? '#ffd23f' : '#ffffff'
  context.strokeText(text, 64, 32)
  context.fillText(text, 64, 32)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

interface Floating {
  sprite: THREE.Sprite
  left: number
}

export class DamageNumbersView {
  readonly group = new THREE.Group()
  private readonly shown: Floating[] = []
  private readonly textures = new Map<string, THREE.Texture>()
  private readonly painter: NumberPainter
  private next = 0

  constructor(painter: NumberPainter = paint) {
    this.painter = painter
    this.group.name = 'damage-numbers'
  }

  show(x: number, y: number, z: number, damage: number): void {
    const text = String(Math.max(1, Math.round(damage)))
    const heavy = damage >= HEAVY_HIT
    const key = `${text}:${heavy}`
    let texture = this.textures.get(key)
    if (!texture) {
      texture = this.painter(text, heavy)
      this.textures.set(key, texture)
    }
    const floating = this.take()
    const material = floating.sprite.material
    material.map = texture
    material.opacity = 1
    // Successive hits fan out instead of stacking.
    const side = ((this.next % 5) - 2) * 0.22
    floating.sprite.position.set(x + side, y, z + side * 0.5)
    const size = heavy ? SIZE * 1.4 : SIZE
    floating.sprite.scale.set(size * 2, size, 1)
    floating.sprite.visible = true
    floating.left = LIFE
  }

  update(dt: number): void {
    for (const floating of this.shown) {
      if (floating.left <= 0) continue
      floating.left -= dt
      floating.sprite.position.y += RISE * dt
      floating.sprite.material.opacity = Math.min(1, floating.left / 0.3)
      floating.sprite.visible = floating.left > 0
    }
  }

  dispose(): void {
    for (const { sprite } of this.shown) sprite.material.dispose()
    for (const texture of this.textures.values()) texture.dispose()
    this.textures.clear()
    this.shown.length = 0
    this.group.removeFromParent()
    this.group.clear()
  }

  private take(): Floating {
    const index = this.next++ % POOL
    let floating = this.shown[index]
    if (!floating) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ depthTest: false, fog: false }),
      )
      sprite.renderOrder = 10
      this.group.add(sprite)
      floating = this.shown[index] = { sprite, left: 0 }
    }
    return floating
  }
}
