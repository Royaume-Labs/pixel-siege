/*
 * Models of the enemies: entrance animation, then the clips of each model.
 * Read-only over the objects it is given.
 */
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

import { MEGA_BOSSES } from '../data/mega-bosses.ts'
import { MACHINE_KINDS } from '../data/wounds.ts'
import { spawnStyleOf, type SpawnStyle } from '../data/spawn-styles.ts'
import {
  EnemyWounds,
  HEADLESS_FALL,
  HEADLESS_RUN,
  type WoundSource,
} from './enemy-wounds.ts'
import { mergeStatic } from './merge-static.ts'
import { GoreEffects } from './gore-effects.ts'
import { HealthBarPaints, HealthBarView } from './health-bar-view.ts'
import { FlashPaints, HitReaction } from './hit-reaction.ts'
import {
  ramp,
  SKY_DROP,
  SpawnEffects,
  STRIKE_AT,
  webHeight,
} from './spawn-effects.ts'
import { ZombieAnimator } from './zombie-animator.ts'
import type { ZombieSpec } from '../data/zombies/index.ts'
import type { GltfResource } from './model-loader.ts'

/** How high a bubble carries a monster. */
const FLOAT_HEIGHT = 0.9
/** Turns of a dancing monster, in radians per second. */
const DANCE_SPIN = 9
/** Size of a monster hit by the shrink ray. */
const SHRUNK_SIZE = 0.5

export interface EnemyViewSource {
  id: number
  kind: string
  alive: boolean
  hp: number
  maxHp: number
  position: { x: number; y: number; z: number }
  yaw: number
  radius: number
  height: number
  spawnT: number
  spawnDuration: number
  attackCd: number
  fireCd: number
  summonT?: number
  attackSeq?: number
  attackName?: string
  statusEffects?: { has(id: string): boolean }
  wounds?: WoundSource | null
  definition: {
    col: number
    eye: number
    boss?: { aura: number }
    clips?: ZombieSpec['clips']
  }
}

export interface EnemyViewOptions {
  /** Model of a kind; absent without a browser, boxes stand in. */
  load?: (kind: string) => Promise<GltfResource>
  heightAt: (x: number, z: number) => number
}

const forwardOf = (yaw: number) =>
  new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))

/** Seconds a dead monster stays, the time of its `death` clip. */
const CORPSE_TIME = 1.8
const FADE = 0.15
/** Room between the top of a monster and its health bar, in metres. */
const BAR_GAP = 0.3
/** Blood of one hit: a few drops, more for the share of health it takes. */
const HIT_DROPS = 10
const HIT_DROPS_PER_SHARE = 60
const MAX_HIT_DROPS = 45
const KILL_DROPS = 60
const SPARK_COLOURS = [new THREE.Color(0xffd84a), new THREE.Color(0xfff6c0)]

const PORTAL_COLOURS: Record<string, number> = {
  'burning-one': 0xff7a2a,
  'electric-one': 0x6ae8ff,
  'radiant-one': 0xffe45a,
  'frozen-one': 0xaaf6ff,
  necromancer: 0x8dff6a,
  spitter: 0x9dff5e,
}
const STYLE_COLOURS: Partial<Record<SpawnStyle, number>> = {
  portal: 0xb05aff,
  rift: 0x4ad8ff,
  swoop: 0xff4ad8,
  beam: 0x5affd0,
  'sky-drop': 0xffb060,
}

function colourOf(enemy: EnemyViewSource, style: SpawnStyle) {
  // The young of a boss come in its colour.
  const parent = enemy.kind.replace(/-spawn$/, '')
  const aura =
    enemy.definition.boss?.aura ??
    (parent === enemy.kind ? undefined : MEGA_BOSSES[parent]?.boss.aura)
  return aura ?? PORTAL_COLOURS[enemy.kind] ?? STYLE_COLOURS[style] ?? 0x8dff6a
}

interface Bone {
  node: THREE.Object3D
  rest: THREE.Quaternion
}

interface Rig {
  mixer: THREE.AnimationMixer
  actions: Map<string, THREE.AnimationAction>
  bones: Map<string, Bone>
}

interface View {
  group: THREE.Group
  /** Moved by the entrance, under the position and yaw of the enemy. */
  body: THREE.Group
  box: THREE.Object3D | null
  rig: Rig | null
  style: SpawnStyle
  height: number
  loop: string
  posed: boolean
  hp: number
  attackCd: number
  fireCd: number
  summonT: number
  x: number
  z: number
  corpse: number
  injury: EnemyWounds | null
  wounds: WoundSource | null
  yaw: number
  /** Metres per second, kept by a headless body. */
  speed: number
  /** Absent for the bosses, whose bar is on the HUD. */
  bar: HealthBarView | null
  reaction: HitReaction
  /** Given to the models with their own clips, the zombies. */
  zombie: ZombieAnimator | null
  source: EnemyViewSource
}

const euler = new THREE.Euler()
const turn = new THREE.Quaternion()

/** Rotation in degrees on top of the rest pose. */
function bend(rig: Rig, name: string, x: number, z = 0) {
  const bone = rig.bones.get(name)
  if (!bone) return
  euler.set(THREE.MathUtils.degToRad(x), 0, THREE.MathUtils.degToRad(z))
  bone.node.quaternion.copy(bone.rest).multiply(turn.setFromEuler(euler))
}

function rest(rig: Rig) {
  for (const { node, rest } of rig.bones.values()) node.quaternion.copy(rest)
}

/** Arms forward and up (`raise`, 180 is overhead), elbows `elbow`. */
function arms(rig: Rig, raise: number, elbow: number, spread = 0) {
  for (const [side, sign] of [
    ['right', 1],
    ['left', -1],
  ] as const) {
    bend(rig, `arm_upper_${side}`, raise, sign * spread)
    bend(rig, `arm_lower_${side}`, elbow)
  }
}

/** Hands out first, plant them, push up, stand. */
function climb(view: View, p: number) {
  const { body, height: h, rig } = view
  const out = ramp(p, 0.3, 0.68)
  const up = ramp(p, 0.68, 1)
  const reach = ramp(p, 0.05, 0.3)
  body.position.y =
    -h * (1.3 - reach * 0.36 - out * 0.49 - up * 0.45) +
    Math.sin(up * Math.PI) * h * 0.08
  if (!rig || !rig.bones.has('arm_upper_right')) {
    // No arms: wriggles out, nose up.
    body.position.y = -h * 1.3 * (1 - ramp(p, 0.1, 0.9))
    body.rotation.x = 0.9 * (1 - ramp(p, 0.6, 1))
    body.rotation.z = Math.sin(p * 28) * 0.18 * (1 - p)
    return
  }
  const grope = Math.sin(p * 40) * 14 * (1 - out)
  const raise = (170 + grope) * (1 - out) + 55 * out * (1 - up)
  arms(rig, raise, 45 * out * (1 - up), 22 * (1 - up))
  bend(rig, 'chest', -38 * out * (1 - up))
  bend(rig, 'head', 30 * out * (1 - up))
  bend(rig, 'leg_upper_right', 75 * ramp(p, 0.6, 0.72) * (1 - up))
  bend(rig, 'leg_lower_right', -90 * ramp(p, 0.6, 0.72) * (1 - up))
}

/** Where the body is during its entrance, `p` going from 0 to 1. */
function pose(view: View, p: number) {
  const { body, height: h, rig } = view
  body.position.set(0, 0, 0)
  body.rotation.set(0, 0, 0)
  body.scale.setScalar(1)
  body.visible = true
  if (rig) rest(rig)

  switch (view.style) {
    case 'ground':
    case 'portal':
    case 'burrow':
      climb(view, p)
      break
    case 'splash':
      climb(view, p)
      body.rotation.z += Math.sin(p * 14) * 0.08 * (1 - p)
      break
    case 'rift': {
      const step = ramp(p, 0.15, 0.95)
      body.visible = p > 0.15
      body.position.z = (1 - step) * (view.height * 0.25 + 0.45)
      body.scale.set(0.5 + step * 0.5, 0.8 + step * 0.2, 0.5 + step * 0.5)
      if (rig) {
        const swing = Math.sin(p * 16) * 30 * (1 - step)
        bend(rig, 'leg_upper_right', swing)
        bend(rig, 'leg_upper_left', -swing)
        arms(rig, 70 * (1 - step), 20 * (1 - step))
      }
      break
    }
    case 'web': {
      body.position.y = webHeight(p)
      body.rotation.y = (1 - ramp(p, 0, 0.8)) * Math.PI * 3
      const tucked = 1 - ramp(p, 0.65, 0.9)
      if (!rig) break
      for (let i = 0; i < 4; i++) {
        bend(rig, `leg_${i}_right`, 0, -35 * tucked)
        bend(rig, `leg_${i}_left`, 0, 35 * tucked)
      }
      break
    }
    case 'sky-drop': {
      const fall = Math.min(1, p / 0.65)
      body.position.y = SKY_DROP * (1 - fall * fall)
      const squash = p > 0.65 ? Math.sin(ramp(p, 0.65, 1) * Math.PI) : 0
      body.scale.set(1 + squash * 0.25, 1 - squash * 0.35, 1 + squash * 0.25)
      if (rig)
        arms(rig, 150 * (1 - ramp(p, 0.65, 1)), 15 * (1 - p), 40 * (1 - p))
      break
    }
    case 'beam': {
      const built = ramp(p, 0.15, 0.85)
      body.visible = p > 0.15 && (built > 0.9 || Math.sin(p * 90) > -0.55)
      body.scale.set(1, Math.max(0.02, built), 1)
      break
    }
    case 'swoop': {
      const dive = ramp(p, 0, 1)
      const left = 1 - dive
      // Down a half turn from the rift above and behind.
      body.position.set(
        Math.sin(dive * Math.PI * 2) * 1.6 * left,
        7 * left,
        3.5 * left,
      )
      body.rotation.x = -0.6 * left
      body.scale.setScalar(0.35 + 0.65 * ramp(p, 0, 0.4))
      break
    }
    case 'smoke': {
      const formed = ramp(p, 0.25, 0.9)
      body.visible = p > 0.25 && (p > 0.8 || Math.sin(p * 70) > -0.3)
      body.scale.set(1.7 - formed * 0.7, 0.3 + formed * 0.7, 1.7 - formed * 0.7)
      body.position.y = (1 - formed) * h * 0.25
      if (rig) arms(rig, 40 * (1 - formed), 0, 50 * (1 - formed))
      break
    }
    case 'leap': {
      const jump = ramp(p, 0.2, 0.75)
      body.visible = p > 0.2
      body.position.z = (1 - jump) * 2.4
      body.position.y = Math.sin(jump * Math.PI) * 1.4
      body.rotation.x = Math.sin(jump * Math.PI * 2) * 0.45
      const land = p > 0.75 ? Math.sin(ramp(p, 0.75, 1) * Math.PI) : 0
      body.scale.set(1 + land * 0.1, 1 - land * 0.2, 1 + land * 0.1)
      break
    }
    case 'lightning': {
      body.visible = p >= STRIKE_AT
      const up = ramp(p, 0.52, 0.78)
      body.position.y = -h * 0.16 * (1 - up)
      if (!rig) break
      // Kneels where it landed, then rises and roars.
      const roar = ramp(p, 0.72, 0.82) * (1 - ramp(p, 0.93, 1))
      arms(rig, 25 * (1 - up) - 15 * roar, 30 * (1 - up), 65 * roar)
      bend(rig, 'chest', -35 * (1 - up) + 18 * roar)
      bend(rig, 'head', -30 * (1 - up) + 30 * roar)
      bend(rig, 'jaw', -40 * roar)
      bend(rig, 'leg_upper_right', 70 * (1 - up))
      bend(rig, 'leg_lower_right', -100 * (1 - up))
      break
    }
  }
}

export class EnemyView {
  readonly group = new THREE.Group()
  readonly effects = new SpawnEffects()
  readonly gore = new GoreEffects()
  #options: EnemyViewOptions
  #views = new Map<number, View>()
  #models = new Map<string, GltfResource | null>()
  #seen = new Set<number>()
  #box = new THREE.BoxGeometry(1, 1, 1)
  #bars = new HealthBarPaints()
  #flashes = new FlashPaints()
  #materials = new Map<number, THREE.MeshBasicMaterial>()

  constructor(options: EnemyViewOptions) {
    this.#options = options
    this.group.name = 'enemies'
    this.group.add(this.effects.group, this.gore.group)
  }

  update(dt: number, enemies: readonly EnemyViewSource[]) {
    this.#seen.clear()
    for (const enemy of enemies) {
      if (!enemy.alive) continue
      this.#seen.add(enemy.id)
      let view = this.#views.get(enemy.id)
      view ??= this.#create(enemy)
      this.#animate(view, enemy, dt)
    }
    for (const [id, view] of this.#views) {
      if (this.#seen.has(id)) continue
      if (view.corpse === 0) this.#kill(view)
      view.corpse += dt
      view.reaction.update(dt, view.body, 0)
      view.zombie?.mixer.update(dt)
      view.rig?.mixer.update(dt)
      this.#dying(view, dt)
      const stays = view.zombie?.corpseTime || CORPSE_TIME
      if (view.corpse >= stays || !(view.rig || view.zombie)) {
        this.#remove(id, view)
      }
    }
    this.effects.update(dt)
    this.gore.update(dt)
  }

  dispose() {
    for (const [id, view] of this.#views) this.#remove(id, view)
    this.effects.dispose()
    this.gore.dispose()
    this.group.removeFromParent()
    this.#box.dispose()
    this.#bars.dispose()
    this.#flashes.dispose()
    for (const material of this.#materials.values()) material.dispose()
    this.#materials.clear()
  }

  #create(enemy: EnemyViewSource) {
    const { id, kind, radius, height, definition, position } = enemy
    const body = new THREE.Group()
    const box = new THREE.Group()
    const trunk = this.#mesh(definition.col, radius * 2, height, radius * 2)
    trunk.position.y = height / 2
    // The eye shows where the enemy looks (-Z).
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
      rig: null,
      style: spawnStyleOf(kind),
      height,
      loop: '',
      posed: false,
      hp: enemy.hp,
      attackCd: enemy.attackCd,
      fireCd: enemy.fireCd,
      summonT: enemy.summonT ?? 0,
      x: position.x,
      z: position.z,
      corpse: 0,
      injury: null,
      wounds: enemy.wounds ?? null,
      yaw: enemy.yaw,
      speed: 0,
      // A boss has its bar on the screen.
      bar:
        definition.boss || definition.clips?.dormant
          ? null
          : new HealthBarView(this.#bars),
      reaction: new HitReaction(this.#flashes),
      zombie: null,
      source: enemy,
    }
    if (view.bar) group.add(view.bar.group)
    this.#views.set(id, view)
    if (enemy.spawnT > 0) {
      this.effects.start(view.style, {
        x: position.x,
        y: this.#options.heightAt(position.x, position.z),
        z: position.z,
        yaw: enemy.yaw,
        radius,
        height,
        colour: colourOf(enemy, view.style),
        duration: enemy.spawnDuration,
      })
    }
    this.#dress(view, kind)
    return view
  }

  /** Swaps the box for the model, as soon as it is loaded. */
  #dress(view: View, kind: string) {
    const { load } = this.#options
    if (!load) return
    const loaded = this.#models.get(kind)
    if (loaded) return this.#attach(view, loaded)
    if (this.#models.has(kind)) return
    this.#models.set(kind, null)
    load(kind)
      .then((gltf) => {
        // A zombie comes as a hundred cubes: one draw call each, for each of
        // them in the horde. Its cubes are joined group by group, once.
        mergeStatic(gltf.scene, gltf.animations ?? [])
        this.#models.set(kind, gltf)
        for (const other of this.#views.values()) {
          if (other.box && other.group.userData.kind === kind) {
            this.#attach(other, gltf)
          }
        }
      })
      .catch((error: unknown) => console.warn(error))
  }

  #attach(view: View, gltf: GltfResource) {
    const object = cloneSkinned(gltf.scene)
    const bones = new Map<string, Bone>()
    object.traverse((node) => {
      if ((node as THREE.Bone).isBone) {
        bones.set(node.name, { node, rest: node.quaternion.clone() })
      }
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        // The bounds of a skinned mesh ignore its pose.
        mesh.frustumCulled = false
      }
    })
    const { definition } = view.source
    if (definition.clips) {
      if (view.box) view.body.remove(view.box)
      view.box = null
      view.body.add(object)
      // The entrance is one of its clips: the body itself does not move.
      pose(view, 1)
      view.zombie = new ZombieAnimator(
        object,
        gltf.animations ?? [],
        definition as ZombieSpec,
        view.source,
      )
      return
    }
    const mixer = new THREE.AnimationMixer(object)
    const actions = new Map(
      (gltf.animations ?? []).map((clip) => [
        clip.name,
        mixer.clipAction(clip),
      ]),
    )
    if (view.box) view.body.remove(view.box)
    view.box = null
    view.body.add(object)
    view.rig = { mixer, actions, bones }
    const kind = view.group.userData.kind as string
    view.injury = new EnemyWounds(object, this.gore, kind)
  }

  #animate(view: View, enemy: EnemyViewSource, dt: number) {
    const { position } = enemy
    const lift = enemy.statusEffects?.has('float') ? FLOAT_HEIGHT : 0
    view.group.position.set(position.x, position.y + lift, position.z)
    view.group.rotation.y = enemy.statusEffects?.has('dance')
      ? (view.group.rotation.y + dt * DANCE_SPIN) % (Math.PI * 2)
      : enemy.yaw
    view.group.scale.setScalar(
      enemy.statusEffects?.has('shrink') ? SHRUNK_SIZE : 1,
    )
    const moved = Math.hypot(position.x - view.x, position.z - view.z)
    view.x = position.x
    view.z = position.z
    view.yaw = enemy.yaw
    if (dt > 0 && moved > 0) view.speed = moved / dt

    if (view.zombie) {
      this.#struck(view, enemy, dt)
      view.zombie.update(dt, enemy, dt > 0 ? moved / dt : 0)
      view.hp = enemy.hp
      return
    }

    if (enemy.spawnT > 0) {
      view.posed = true
      pose(view, 1 - enemy.spawnT / enemy.spawnDuration)
      return
    }
    if (view.posed) {
      pose(view, 1)
      view.posed = false
    }
    this.#struck(view, enemy, dt)
    const { rig } = view
    if (rig) {
      this.#loop(view, rig, moved > dt * 0.3 ? 'move' : 'idle')
      // A cooldown going back up is an attack, or a shot.
      if (enemy.attackCd > view.attackCd || enemy.fireCd > view.fireCd) {
        this.#once(rig, 'attack')
      }
      if (enemy.hp < view.hp) this.#once(rig, 'hit')
      if ((enemy.summonT ?? 0) > view.summonT) this.#once(rig, 'summon')
      rig.mixer.update(dt)
      this.#injure(view, dt)
      view.injury?.shed(
        1 - enemy.hp / enemy.maxHp,
        forwardOf(view.yaw),
        view.group.position.y,
      )
    }
    view.hp = enemy.hp
    view.attackCd = enemy.attackCd
    view.fireCd = enemy.fireCd
    view.summonT = enemy.summonT ?? 0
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

  /** Blood out of the chest, or sparks for a machine. */
  #bleed(view: View, count: number) {
    const { group, height, yaw } = view
    const machine = MACHINE_KINDS.has(group.userData.kind as string)
    const forward = forwardOf(yaw)
    const from = group.position.clone().addScaledVector(forward, 0.25)
    from.y += height * 0.6
    // Shots come from the front, what they take flies out behind.
    this.gore.spray(
      from,
      forward.multiplyScalar(-2),
      group.position.y,
      count,
      machine ? SPARK_COLOURS : [],
      !machine,
    )
  }

  /** Tears off the new wounds and holds the pose they force. */
  #injure(view: View, dt: number) {
    const { rig, wounds, group } = view
    if (!rig || !wounds || !view.injury) return
    view.injury.apply(wounds, forwardOf(view.yaw), group.position.y)
    view.injury.pose(
      view.body,
      (side, raise) => {
        bend(rig, `arm_upper_${side}`, raise)
        bend(rig, `arm_lower_${side}`, 20)
      },
      () => {
        // Eyes on the prey, not in the dirt.
        bend(rig, 'neck', 45)
        bend(rig, 'head', 20)
      },
      // The height of the model, not the lowered one of a crawling body.
      view.height,
      dt,
    )
  }

  /** A headless body runs on for a moment, then pitches forward. */
  #dying(view: View, dt: number) {
    const { injury, rig, body, group } = view
    if (!rig || !injury) return
    this.#injure(view, dt)
    if (!injury.headless || injury.crawling) return
    if (view.corpse < HEADLESS_RUN + HEADLESS_FALL) {
      group.position.x -= Math.sin(view.yaw) * view.speed * dt
      group.position.z -= Math.cos(view.yaw) * view.speed * dt
    }
    const fall = ramp(view.corpse, HEADLESS_RUN, HEADLESS_RUN + HEADLESS_FALL)
    // On all fours it rolls over, standing it pitches forward.
    if (injury.posture === 'low') body.rotation.z = 1.4 * fall * fall
    else body.rotation.x = -1.5 * fall * fall
    body.position.y = 0.18 * fall
  }

  #loop(view: View, rig: Rig, name: string) {
    if (view.loop === name) return
    const next = rig.actions.get(name)
    if (!next) return
    rig.actions.get(view.loop)?.fadeOut(FADE)
    next.reset().fadeIn(FADE).play()
    view.loop = name
  }

  #once(rig: Rig, name: string) {
    const action = rig.actions.get(name)
    if (!action || (name === 'hit' && action.isRunning())) return
    action.reset().setLoop(THREE.LoopOnce, 1).setEffectiveWeight(3).play()
  }

  #kill(view: View) {
    if (view.bar) view.bar.group.visible = false
    this.#bleed(view, KILL_DROPS)
    if (view.zombie) return view.zombie.die(view.wounds)
    // The shot that killed tears off its part before the body falls.
    this.#injure(view, 0)
    // Headless or crawling bodies have their own way down.
    if (view.injury?.headless || view.injury?.crawling) return
    const death = view.rig?.actions.get('death')
    if (!view.rig || !death) return
    view.rig.mixer.stopAllAction()
    death.reset().setLoop(THREE.LoopOnce, 1)
    death.clampWhenFinished = true
    death.play()
  }

  #remove(id: number, view: View) {
    view.reaction.restore()
    view.rig?.mixer.stopAllAction()
    view.zombie?.mixer.stopAllAction()
    view.injury?.dispose()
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
