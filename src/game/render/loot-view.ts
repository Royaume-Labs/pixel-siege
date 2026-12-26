/*
 * Chests, what lies in them and the pickups, drawn from their models. A box
 * stands in for a model that is still loading. Read-only over what it is given.
 */
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

import { chestModel, ITEM_MODELS, type ChestStyle } from '../data/loot-models.ts'
import type { GltfResource } from './model-loader.ts'

/** Past this distance loot is not worth a draw call. */
const VIEW_DISTANCE = 60
const SPIN_SPEED = 1.5

export interface LootViewSource {
  /** Vending machines, standing for the whole run. */
  machines?: readonly {
    id: number
    model: string
    x: number
    z: number
    yaw: number
  }[]
  pickups: readonly {
    id: number
    kind: string
    x: number
    y: number
    z: number
  }[]
  chests: readonly {
    id: number
    x: number
    z: number
    style?: ChestStyle
    content: {
      type: string
      weaponId?: string
    }
    container: {
      state: string
      definition: {
        openSeconds: number
        slots: readonly {
          x: number
          y: number
          z: number
        }[]
      }
    }
  }[]
}

export interface LootViewOptions {
  heightAt: (x: number, z: number) => number
  /** Absent without a browser: boxes stand in. */
  load?: (name: string) => Promise<GltfResource>
}

/** A weapon found in an open chest, for the view of the weapons lying. */
export interface ShownWeapon {
  id: number
  runtime: {
    id: string
  }
  x: number
  y: number
  z: number
}

interface Shown {
  group: THREE.Group
  state: string
  mixer?: THREE.AnimationMixer
  clips?: Map<string, THREE.AnimationAction>
}

export class LootView {
  readonly group = new THREE.Group()
  /** Refreshed by `update`. */
  readonly weapons: ShownWeapon[] = []
  readonly #options: LootViewOptions
  readonly #shown = new Map<string, Shown>()
  readonly #models = new Map<string, Promise<GltfResource>>()
  readonly #seen = new Set<string>()
  readonly #box = new THREE.BoxGeometry(0.4, 0.3, 0.4)
  readonly #standIn = new THREE.MeshBasicMaterial({ color: 0xc8913a })
  #angle = 0

  constructor(options: LootViewOptions) {
    this.#options = options
    this.group.name = 'loot'
  }

  update(
    dt: number,
    { pickups, chests, machines = [] }: LootViewSource,
    viewer: {
      x: number
      z: number
    },
  ) {
    this.#seen.clear()
    this.weapons.length = 0
    this.#angle += dt * SPIN_SPEED
    const near = (at: { x: number; z: number }) => Math.hypot(at.x - viewer.x, at.z - viewer.z) < VIEW_DISTANCE

    for (const machine of machines) {
      if (!near(machine)) continue

      const { group } = this.#show(`machine-${machine.id}`, machine.model)
      const { x, z } = machine
      group.position.set(x, this.#options.heightAt(x, z), z)
      group.rotation.y = machine.yaw
    }

    for (const pickup of pickups) {
      const model = ITEM_MODELS[pickup.kind]

      if (!model || !near(pickup)) continue

      const { group } = this.#show(`pickup-${pickup.id}`, model)
      group.position.set(pickup.x, pickup.y - 0.2, pickup.z)
      group.rotation.y = this.#angle
    }

    for (const chest of chests) {
      if (!near(chest)) continue

      const { state, definition } = chest.container
      const model = chestModel(chest.style ?? 'home', chest.id)
      const shown = this.#show(`chest-${chest.id}`, model)
      const floor = this.#options.heightAt(chest.x, chest.z)
      shown.group.position.set(chest.x, floor, chest.z)
      this.#pose(shown, state, definition.openSeconds)
      shown.mixer?.update(dt)

      if (state !== 'open') continue

      const [slot] = definition.slots
      const at = { x: chest.x + slot.x, y: floor + slot.y, z: chest.z + slot.z }
      const { type, weaponId } = chest.content

      if (type === 'weapon' && weaponId) {
        this.weapons.push({
          id: chest.id,
          runtime: { id: weaponId },
          ...at,
        })
        continue
      }

      const item = ITEM_MODELS[type]

      if (!item) continue

      const content = this.#show(`content-${chest.id}`, item).group
      content.position.set(at.x, at.y, at.z)
      content.rotation.y = this.#angle
    }

    for (const [key, { group }] of this.#shown) {
      if (this.#seen.has(key)) continue

      this.group.remove(group)
      this.#shown.delete(key)
    }
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    this.#shown.clear()
    this.#models.clear()
    this.#box.dispose()
    this.#standIn.dispose()
  }

  #show(key: string, model: string): Shown {
    this.#seen.add(key)
    let shown = this.#shown.get(key)

    if (shown) return shown

    shown = { group: new THREE.Group(), state: '' }
    this.#shown.set(key, shown)
    this.group.add(shown.group)
    const { load } = this.#options
    const standIn = new THREE.Mesh(this.#box, this.#standIn)
    standIn.position.y = 0.15
    shown.group.add(standIn)

    if (!load) return shown

    let loading = this.#models.get(model)
    if (!loading) this.#models.set(model, (loading = load(model)))
    const target = shown
    loading
      .then((gltf) => {
        if (this.#shown.get(key) !== target) return

        const object = clone(gltf.scene)
        object.traverse((node) => (node.castShadow = true))
        target.group.remove(standIn)
        target.group.add(object)

        if (!gltf.animations?.length) return

        const mixer = new THREE.AnimationMixer(object)
        target.mixer = mixer
        target.clips = new Map(
          gltf.animations.map((clip) => [
            clip.name,
            mixer.clipAction(clip),
          ]),
        )
        // Posed again at the next frame.
        target.state = ''
      })
      .catch((error: unknown) => console.warn(error))
    return shown
  }

  /** `closed`, `opening` then `open`; an emptied chest stays open. */
  #pose(shown: Shown, state: string, openSeconds: number) {
    const name = state === 'emptied' ? 'open' : state
    const action = shown.clips?.get(name)

    if (!action || shown.state === name) return

    shown.state = name
    shown.mixer!.stopAllAction()
    action.reset()
    action.setLoop(THREE.LoopOnce, 1)
    action.clampWhenFinished = true
    if (name === 'opening') action.setDuration(openSeconds)
    action.play()
  }
}
