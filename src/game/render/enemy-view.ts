/*
 * Models of the zombies: a box until the model has loaded, then the clips of
 * the model. Read-only over the objects it is given.
 */
import * as THREE from "three"

import type { ZombieSpec } from "@/game/data/zombies/index"
import { filedAssetId } from "@/game/render/asset-registry"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import { GoreEffects } from "@/game/render/gore-effects"
import { HealthBarPaints, HealthBarView } from "@/game/render/health-bar-view"
import { FlashPaints, HitReaction } from "@/game/render/hit-reaction"
import { mergeStatic } from "@/game/render/merge-static"
import { instanceOf } from "@/game/render/model-loader"
import { drawingCanvas } from "@/game/render/page"
import { QUALITY, type Quality, type ZombieAnimation } from "@/game/render/quality"
import { ramp, SpawnEffects } from "@/game/render/spawn-effects"
import { ZombieAnimator, type WoundSource } from "@/game/render/zombie-animator"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"

/** Seconds a dead zombie stays, when its death clip does not tell. */
const CORPSE_TIME = 1.8
/** Room between the top of a zombie and its health bar, in metres. */
const BAR_GAP = 0.3
/** Blood of one hit: a few drops, more for the share of health it takes. */
const HIT_DROPS = 10
const HIT_DROPS_PER_SHARE = 60
const MAX_HIT_DROPS = 45
const KILL_DROPS = 60

export interface EnemyViewSource {
  id: number
  kind: string
  alive: boolean
  hp: number
  maxHp: number
  position: {
    x: number
    y: number
    z: number
  }
  yaw: number
  radius: number
  height: number
  spawnT: number
  spawnDuration: number
  attackSeq?: number
  attackName?: string
  wounds?: WoundSource | null
  definition: {
    col: number
    eye: number
    clips?: ZombieSpec["clips"]
  }
}

/** Where someone stands on the ground: the player a cadence is measured from, a zombie it is measured to. */
type Standing = {
  x: number
  z: number
}

export interface EnemyViewOptions {
  /** The models of the game; absent without a browser, boxes stand in. */
  models?: ModelSource
  heightAt: (x: number, z: number) => number
}

interface View {
  group: THREE.Group
  /** Shaken by the hits, under the position and yaw of the zombie. */
  body: THREE.Group
  /** Stand-in until the model has loaded. */
  box: THREE.Object3D | null
  height: number
  hp: number
  x: number
  z: number
  yaw: number
  corpse: number
  wounds: WoundSource | null
  /** Absent for the bosses, whose bar is on the HUD. */
  bar: HealthBarView | null
  reaction: HitReaction
  /** Arrow of the hunt over the zombie, once it was shown. */
  mark: THREE.Sprite | null
  bob: number
  zombie: ZombieAnimator | null
  /** Spawn time seen last: it rises when the zombie is brought back. */
  spawnT: number
  source: EnemyViewSource
}

/** The stand-in digs its way out, `p` going from 0 to 1. */
const climb = ({ box, height }: View, p: number) => {
  if (!box) return

  box.position.y = -height * 1.3 * (1 - ramp(p, 0.1, 0.9))
  box.rotation.x = 0.9 * (1 - ramp(p, 0.6, 1))
  box.rotation.z = Math.sin(p * 28) * 0.18 * (1 - p)
}

export class EnemyView implements LoadFailures {
  readonly group = new THREE.Group()
  readonly effects = new SpawnEffects()
  readonly gore = new GoreEffects()
  loadError: unknown = null
  #options: EnemyViewOptions
  #views = new Map<number, View>()
  /** The model of each kind asked for, its cubes joined once: `null` until one is in, for good when it failed. */
  #models = new Map<string, ModelInstance | null>()
  /** Loads under way, by kind: whoever asks while one runs waits for the same. */
  #pending = new Map<string, Promise<ModelInstance | null>>()
  /** What joining the cubes of the models made: the view's to free. */
  #joined: THREE.BufferGeometry[] = []
  #seen = new Set<number>()
  #box = new THREE.BoxGeometry(1, 1, 1)
  #bars = new HealthBarPaints()
  #flashes = new FlashPaints()
  #materials = new Map<number, THREE.MeshBasicMaterial>()
  #markPaint: THREE.CanvasTexture | null = null
  /** Frames so far: zombies of different ids follow on different ones. */
  #frame = 0
  /** What the quality asks, the highest until `setQuality` says: whether the zombies cast a shadow, and how far their clips follow. */
  #shadows = QUALITY.high.zombieShadows
  #animation: ZombieAnimation = QUALITY.high.zombieAnimation

  constructor(options: EnemyViewOptions) {
    this.#options = options
    this.group.name = "enemies"
    this.group.add(this.effects.group, this.gore.group)
  }

  /**
   * `viewer` is where the player stands: far from it, the clips of the
   * zombies follow less often. Absent, they all follow every frame.
   */
  update(dt: number, enemies: readonly EnemyViewSource[], glow = 0, viewer?: Standing) {
    this.#seen.clear()
    this.#frame++

    for (const enemy of enemies) {
      if (!enemy.alive) continue

      this.#seen.add(enemy.id)
      const view = this.#views.get(enemy.id) ?? this.#create(enemy)
      this.#animate(view, enemy, dt, this.#follows(enemy.position, viewer, enemy.id))
      this.#mark(view, enemy, dt, glow)
    }

    for (const [id, view] of this.#views) {
      if (this.#seen.has(id)) continue

      if (view.corpse === 0) this.#kill(view)
      view.corpse += dt
      view.reaction.update(dt, view.body, 0)
      view.zombie?.tick(dt, this.#follows(view.group.position, viewer, id))
      const stays = view.zombie?.corpseTime || CORPSE_TIME
      if (view.corpse >= stays || !view.zombie) this.#remove(id, view)
    }

    this.effects.update(dt)
    this.gore.update(dt)
  }

  /**
   * The share of `quality` that is the zombies': whether they cast a shadow,
   * and how far their clips follow every frame. Those shown follow it at
   * once, the others as they come.
   */
  setQuality(quality: Quality) {
    const { zombieShadows, zombieAnimation } = quality

    this.#shadows = zombieShadows
    this.#animation = zombieAnimation

    for (const { body, zombie } of this.#views.values()) {
      if (!zombie) continue

      // Only the model stands under the body: its box was taken away.
      body.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) node.castShadow = zombieShadows
      })
    }
  }

  /**
   * Loads and joins the models of `kinds` before any shows up: during a break,
   * not in the middle of a fight. Resolves once each was tried; one that
   * fails keeps its boxes, as it would have.
   */
  async preload(kinds: readonly string[]) {
    const { models } = this.#options

    if (!models) return

    const loads: Promise<unknown>[] = []

    for (const kind of kinds) {
      if (!this.#models.get(kind)) loads.push(this.#fetch(kind))
    }

    await Promise.all(loads)
  }

  dispose() {
    for (const [id, view] of this.#views) this.#remove(id, view)

    this.effects.dispose()
    this.gore.dispose()
    this.group.removeFromParent()
    this.#box.dispose()
    this.#bars.dispose()
    this.#flashes.dispose()
    this.#markPaint?.dispose()

    for (const material of this.#materials.values()) material.dispose()

    this.#materials.clear()

    for (const model of this.#models.values()) model?.dispose()
    for (const geometry of this.#joined) geometry.dispose()
  }

  #create(enemy: EnemyViewSource) {
    const { id, kind, radius, height, definition, position } = enemy
    const body = new THREE.Group()
    const box = new THREE.Group()
    const trunk = this.#mesh(definition.col, radius * 2, height, radius * 2)
    trunk.position.y = height / 2
    // The eye shows where the zombie looks (-Z).
    const eye = this.#mesh(definition.eye, radius, height * 0.1, 0.1)
    eye.position.set(0, height * 0.75, -radius)
    box.add(trunk, eye)
    body.add(box)
    const group = new THREE.Group().add(body)
    group.userData.kind = kind
    this.group.add(group)
    const view: View = {
      group,
      body,
      box,
      height,
      hp: enemy.hp,
      x: position.x,
      z: position.z,
      yaw: enemy.yaw,
      corpse: 0,
      wounds: enemy.wounds ?? null,
      bar: definition.clips?.dormant ? null : new HealthBarView(this.#bars),
      reaction: new HitReaction(this.#flashes),
      mark: null,
      bob: 0,
      zombie: null,
      spawnT: enemy.spawnT,
      source: enemy,
    }
    if (view.bar) group.add(view.bar.group)
    this.#views.set(id, view)

    if (enemy.spawnT > 0) this.#unearth(enemy)

    this.#dress(view, kind)
    return view
  }

  /** Swaps the box for the model, as soon as it is loaded. */
  #dress(view: View, kind: string) {
    if (!this.#options.models) return

    const model = this.#models.get(kind)

    if (model) return this.#attach(view, model)
    // In flight, or failed for good: the box stays until the model comes, or for the run.
    if (!this.#models.has(kind)) this.#fetch(kind)
  }

  /** The model of a kind once it was tried: joined once, and shared by all who ask while it loads. */
  #fetch(kind: string): Promise<ModelInstance | null> {
    const flight = this.#pending.get(kind)

    if (flight) return flight

    const known = this.#models.get(kind)

    // Asked for already: the model is in, or it failed for good.
    if (known !== undefined) return Promise.resolve(known)

    const { models } = this.#options

    if (!models) return Promise.resolve(null)

    this.#models.set(kind, null)
    const promise = models
      .create(filedAssetId(`enemies/${kind}`))
      .then((model) => {
        // A zombie comes as a hundred cubes: one draw call each, for each of
        // them in the horde. Its cubes are joined group by group, once.
        this.#joined.push(...mergeStatic(model.object, model.animations))
        this.#models.set(kind, model)

        for (const other of this.#views.values()) {
          if (other.box && other.group.userData.kind === kind) {
            this.#attach(other, model)
          }
        }

        return model
      })
      .catch((error: unknown) => {
        loadFailed(this, `the ${kind} zombie`, error)
        return null
      })
      .finally(() => this.#pending.delete(kind))

    this.#pending.set(kind, promise)
    return promise
  }

  #attach(view: View, model: ModelInstance) {
    const { object, animations } = instanceOf(model)
    object.traverse((node) => {
      const mesh = node as THREE.Mesh

      if (!mesh.isMesh) return

      mesh.castShadow = this.#shadows
      // No model of a zombie is skinned: its cubes hang from pivots, so the bounds of a mesh follow its pose, and what is out of sight is not drawn.
      mesh.frustumCulled = true
    })
    if (view.box) view.body.remove(view.box)
    view.box = null
    view.body.add(object)
    view.zombie = new ZombieAnimator(object, animations, view.source.definition as ZombieSpec, view.source)
  }

  #animate(view: View, enemy: EnemyViewSource, dt: number, follow: boolean) {
    const { position } = enemy
    view.group.position.set(position.x, position.y, position.z)
    view.group.rotation.y = enemy.yaw
    const moved = Math.hypot(position.x - view.x, position.z - view.z)
    view.x = position.x
    view.z = position.z
    view.yaw = enemy.yaw
    this.#struck(view, enemy, dt)
    view.zombie?.update(dt, enemy, dt > 0 ? moved / dt : 0, follow)
    climb(view, 1 - Math.max(0, enemy.spawnT) / enemy.spawnDuration)
    view.hp = enemy.hp
    // Out of the ground again: the zombie was brought back within sight of the player.
    if (enemy.spawnT > view.spawnT) this.#unearth(enemy)
    view.spawnT = enemy.spawnT
  }

  /**
   * Whether the clips of zombie `id`, at `at`, follow this frame: every frame
   * near the player, less often further, as the quality says. Zombies of
   * different ids follow on different frames, so the far ones never move as one.
   */
  #follows(at: Standing, viewer: Standing | undefined, id: number) {
    if (!viewer) return true

    const { near, far, steps } = this.#animation
    const distance = Math.hypot(at.x - viewer.x, at.z - viewer.z)
    const step = distance < near ? steps[0] : distance < far ? steps[1] : steps[2]

    return this.#frame % step === id % step
  }

  /** The hole a zombie digs its way out of, at its feet. */
  #unearth(enemy: EnemyViewSource) {
    const { position, radius } = enemy

    this.effects.start({
      x: position.x,
      y: this.#options.heightAt(position.x, position.z),
      z: position.z,
      yaw: enemy.yaw,
      radius,
      duration: enemy.spawnDuration,
    })
  }

  /** Health bar, flash and blood of the damage taken since the last frame. */
  #struck(view: View, enemy: EnemyViewSource, dt: number) {
    if (view.bar) {
      view.bar.group.position.y = enemy.height + BAR_GAP
      view.bar.update(dt, enemy.hp, enemy.maxHp)
    }

    const damage = view.reaction.update(dt, view.body, view.hp - enemy.hp)

    if (damage === 0) return

    const drops = HIT_DROPS + (damage / enemy.maxHp) * HIT_DROPS_PER_SHARE
    this.#bleed(view, Math.round(Math.min(MAX_HIT_DROPS, drops)))
  }

  /** Shots come from the front, what they take flies out behind. */
  #bleed({ group, height, yaw }: View, count: number) {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const from = group.position.clone().addScaledVector(forward, 0.25)
    from.y += height * 0.6
    this.gore.spray(from, forward.multiplyScalar(-2), group.position.y, count)
  }

  #kill(view: View) {
    if (view.bar) view.bar.group.visible = false
    if (view.mark) view.mark.visible = false
    this.#bleed(view, KILL_DROPS)
    view.zombie?.die(view.wounds)
  }

  /**
   * The mark of the hunt: an arrow over the zombie, drawn whatever stands
   * between, as plainly as the squad has been left looking for it.
   */
  #mark(view: View, enemy: EnemyViewSource, dt: number, glow: number) {
    if (glow <= 0) {
      if (view.mark) view.mark.visible = false
      return
    }

    // The texture needs a canvas: without a page the mark stays off.
    if (!view.mark) {
      const paint = this.#markTexture()
      if (paint) {
        const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint, depthTest: false, depthWrite: false, transparent: true, fog: false }))
        mark.renderOrder = 30
        view.group.add(mark)
        view.mark = mark
      }
    }

    if (!view.mark) return

    view.mark.visible = true
    view.bob += dt
    view.mark.position.set(0, enemy.height + BAR_GAP + 0.6 + Math.sin(view.bob * 4) * 0.12, 0)
    view.mark.scale.set(0.7, 0.9, 1)
    view.mark.material.opacity = glow * (0.65 + 0.35 * Math.sin(view.bob * 6))
  }

  #markTexture() {
    if (this.#markPaint) return this.#markPaint

    const drawn = drawingCanvas(64, 96)

    if (!drawn) return null

    const { canvas, context } = drawn
    context.fillStyle = "#ff5a2a"
    context.strokeStyle = "#1a0d0a"
    context.lineWidth = 6
    context.beginPath()
    context.moveTo(32, 88)
    context.lineTo(6, 40)
    context.lineTo(22, 40)
    context.lineTo(22, 6)
    context.lineTo(42, 6)
    context.lineTo(42, 40)
    context.lineTo(58, 40)
    context.closePath()
    context.stroke()
    context.fill()
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    this.#markPaint = texture

    return texture
  }

  #remove(id: number, view: View) {
    view.reaction.restore()
    view.zombie?.mixer.stopAllAction()
    this.group.remove(view.group)
    this.#views.delete(id)
  }

  #mesh(colour: number, width: number, height: number, depth: number) {
    let material = this.#materials.get(colour)

    if (!material) {
      material = new THREE.MeshBasicMaterial({ color: colour })
      this.#materials.set(colour, material)
    }

    const mesh = new THREE.Mesh(this.#box, material)
    mesh.scale.set(width, height, depth)
    return mesh
  }
}
