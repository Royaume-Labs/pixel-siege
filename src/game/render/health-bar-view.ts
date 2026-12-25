/*
 * Health bar floating over one monster, drawn from its first wound on. A pale
 * trail shows what the last hits took before it drains.
 */
import * as THREE from 'three'

export const BAR_WIDTH = 0.9
const BAR_HEIGHT = 0.1
const BORDER = 0.035
/** Share of the whole bar the trail loses per second. */
const DRAIN = 0.7
/** Seconds the trail holds before it drains. */
const HOLD = 0.25

/** From the health left at which each colour applies. */
const FILLS = [
  { above: 0.6, colour: 0x54d13a },
  { above: 0.3, colour: 0xf2a922 },
  { above: 0, colour: 0xe02b20 },
]

function paint(colour: number, opacity = 1) {
  return new THREE.SpriteMaterial({
    color: colour,
    opacity,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  })
}

/** Shared by every bar. */
export class HealthBarPaints {
  readonly frame = paint(0x140a08, 0.85)
  readonly trail = paint(0xfff1d0)
  readonly fills = FILLS.map(({ colour }) => paint(colour))

  fill(share: number) {
    const at = FILLS.findIndex(({ above }) => share > above)
    return this.fills[at < 0 ? this.fills.length - 1 : at]
  }

  dispose() {
    for (const material of [this.frame, this.trail, ...this.fills]) {
      material.dispose()
    }
  }
}

/** A sprite filling the bar from its left edge up to `share`. */
function stretch(sprite: THREE.Sprite, share: number) {
  const width = Math.max(share, 0.001)
  sprite.scale.set(BAR_WIDTH * width, BAR_HEIGHT, 1)
  // Sprites turn around their centre, which stays on the middle of the bar.
  sprite.center.set(0.5 / width, 0.5)
}

export class HealthBarView {
  readonly group = new THREE.Group()
  readonly #paints: HealthBarPaints
  readonly #trail: THREE.Sprite
  readonly #fill: THREE.Sprite
  #share = 1
  #shown = 1
  #hold = 0

  constructor(paints: HealthBarPaints) {
    this.#paints = paints
    const frame = new THREE.Sprite(paints.frame)
    frame.scale.set(BAR_WIDTH + BORDER * 2, BAR_HEIGHT + BORDER * 2, 1)
    this.#trail = new THREE.Sprite(paints.trail)
    this.#fill = new THREE.Sprite(paints.fills[0])
    for (const [order, sprite] of [frame, this.#trail, this.#fill].entries()) {
      sprite.renderOrder = 7 + order
      this.group.add(sprite)
    }
    this.group.name = 'health-bar'
    this.group.visible = false
  }

  /** Part of the bar still filled, and of the trail behind it. */
  get shares() {
    return { fill: this.#share, trail: this.#shown }
  }

  update(dt: number, hp: number, maxHp: number) {
    const share = THREE.MathUtils.clamp(maxHp > 0 ? hp / maxHp : 0, 0, 1)
    if (share < this.#share) this.#hold = HOLD
    this.#share = share
    if (this.#hold > 0) this.#hold -= dt
    else this.#shown -= DRAIN * dt
    this.#shown = Math.max(this.#shown, share)
    this.group.visible = share > 0 && share < 1
    this.#fill.material = this.#paints.fill(share)
    stretch(this.#fill, share)
    stretch(this.#trail, this.#shown)
  }
}
