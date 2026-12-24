/*
 * Draws the volumes of the catalogue: puddles, lava vents, fires and banks of
 * fog, around the viewer. Where and how long is `world/environment/effects.ts`.
 */
import * as THREE from 'three'

import { MATERIALS } from '../data/materials.ts'
import { EFFECT_TUNING, VOLUMES, type VolumeId } from '../data/volumes.ts'
import {
  fillPuddles,
  FireField,
  lavaAt,
  spotsAround,
} from '../world/environment/effects.ts'
import { LAKE_TEXTURE } from './surfaces.ts'

/** Cubes of one flame, and of the smoke above it. */
const FLAMES = 14
const SMOKE = 5
const PUDDLES = 24
const VENTS = 4
const BANKS = 10
const FOG_PUFFS = 6
const FLAME_COLOURS = [0xffe27a, 0xff9a2a, 0xe0451a]
const CRUST = new THREE.Color(0x3a1408)
const HOT = new THREE.Color(0xffffff)

export interface EffectsViewOptions {
  seed: string
  biome: string
  heightAt: (x: number, z: number) => number
  /** Ground with no building, road or water on it. */
  isOpen: (x: number, z: number, radius: number) => boolean
  /** Absent without assets: flat colours stand in. */
  texture?: (name: string) => THREE.Texture
}

export interface EffectsSky {
  weather: string
  fall: number
  wind: number
  fog: number
}

export class EffectsView {
  readonly group = new THREE.Group()
  readonly fires = new FireField()
  readonly #options: EffectsViewOptions
  #puddleLevel = 0
  readonly #puddles: THREE.InstancedMesh
  readonly #vents: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial }[] =
    []
  readonly #flames: THREE.InstancedMesh
  readonly #smoke: THREE.InstancedMesh
  readonly #fog: THREE.InstancedMesh
  readonly #dummy = new THREE.Object3D()
  readonly #colour = new THREE.Color()
  readonly #owned: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] =
    []

  constructor(options: EffectsViewOptions) {
    this.#options = options
    this.group.name = 'effects'
    const { texture } = options
    // Its own copy: the texture slides while the source may be shared.
    const skin = (name: string, flat: number) => {
      if (!texture) return { color: flat }
      const map = this.#own(texture(name).clone())
      return { map }
    }
    const disc = this.#own(
      new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    )
    const cube = this.#own(new THREE.BoxGeometry(1, 1, 1))

    this.#puddles = this.#batch(
      disc,
      new THREE.MeshBasicMaterial({
        ...skin(LAKE_TEXTURE, 0x3f7f8a),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      }),
      PUDDLES,
    )
    for (let i = 0; i < VENTS; i++) {
      const material = this.#own(
        new THREE.MeshBasicMaterial({
          ...skin(MATERIALS.lava.textures[0], 0xff5a1f),
          polygonOffset: true,
          polygonOffsetFactor: -3,
        }),
      )
      const mesh = new THREE.Mesh(disc, material)
      mesh.visible = false
      this.group.add(mesh)
      this.#vents.push({ mesh, material })
    }
    const capacity = EFFECT_TUNING.fire.max
    this.#flames = this.#batch(
      cube,
      new THREE.MeshBasicMaterial(),
      capacity * FLAMES,
    )
    this.#smoke = this.#batch(
      cube,
      new THREE.MeshBasicMaterial({
        color: 0x2a2624,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
      capacity * SMOKE,
    )
    this.#fog = this.#batch(
      this.#own(new THREE.IcosahedronGeometry(1, 1)),
      new THREE.MeshBasicMaterial({
        color: 0xc8d0d6,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      }),
      BANKS * FOG_PUFFS,
    )
  }

  /** A blast on burnable ground starts a fire. */
  blast(x: number, z: number, radius: number): void {
    if (radius < EFFECT_TUNING.fire.minBlast || !this.#burns(x, z)) return
    this.fires.light(x, z)
  }

  update(
    viewer: { x: number; z: number },
    sky: EffectsSky,
    time: number,
    dt: number,
  ): void {
    const rain = sky.weather === 'rain' || sky.weather === 'storm'
    const snow = sky.weather === 'snow'
    this.#drawPuddles(viewer, rain ? sky.fall : 0, dt)
    this.#drawVents(viewer, time)
    // The wind turns slowly over the run.
    const wind = { x: Math.cos(time / 200), z: Math.sin(time / 200) }
    const wet = rain || snow ? Math.min(1, sky.fall) : 0
    this.fires.step(dt, wind, wet, (x, z) => this.#burns(x, z))
    this.#drawFires(time)
    this.#drawFog(viewer, sky, wind, time)
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const owned of this.#owned) owned.dispose()
    this.#owned.length = 0
    this.fires.clear()
    this.group.clear()
  }

  #burns(x: number, z: number) {
    const { flammableBiomes } = EFFECT_TUNING
    return (
      (flammableBiomes as readonly string[]).includes(this.#options.biome) &&
      this.#options.isOpen(x, z, VOLUMES['fire-patch'].radius)
    )
  }

  /** Open and flat enough for a pool of `id` to lie there. */
  #holds(x: number, z: number, id: VolumeId) {
    const { heightAt, isOpen } = this.#options
    const r = VOLUMES[id].radius
    const at = heightAt(x, z)
    return (
      isOpen(x, z, r) &&
      [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
      ].every(([dx, dz]) => Math.abs(heightAt(x + dx, z + dz) - at) < 0.12)
    )
  }

  #drawPuddles(viewer: { x: number; z: number }, rain: number, dt: number) {
    this.#puddleLevel = fillPuddles(this.#puddleLevel, rain, dt)
    const mesh = this.#puddles
    let count = 0
    if (this.#puddleLevel > 0) {
      const { seed, heightAt } = this.#options
      for (const spot of spotsAround(seed, 'puddle', viewer.x, viewer.z)) {
        if (count === PUDDLES || !this.#holds(spot.x, spot.z, 'puddle')) {
          continue
        }
        const size =
          VOLUMES.puddle.radius * (0.5 + spot.roll / 2) * this.#puddleLevel
        this.#dummy.position.set(
          spot.x,
          heightAt(spot.x, spot.z) + 0.04,
          spot.z,
        )
        this.#dummy.rotation.set(0, spot.roll * Math.PI * 2, 0)
        this.#dummy.scale.set(size, 1, size * 0.7)
        this.#place(mesh, count++)
      }
    }
    this.#commit(mesh, count)
  }

  #drawVents(viewer: { x: number; z: number }, time: number) {
    const { seed, biome, heightAt } = this.#options
    const vents = (EFFECT_TUNING.lavaBiomes as readonly string[]).includes(
      biome,
    )
      ? spotsAround(seed, 'lava', viewer.x, viewer.z).filter((spot) =>
          this.#holds(spot.x, spot.z, 'lava-flow'),
        )
      : []
    this.#vents.forEach(({ mesh, material }, i) => {
      const spot = vents[i]
      mesh.visible = spot !== undefined
      if (!spot) return
      const { id, heat } = lavaAt(time, spot.roll)
      const volume = VOLUMES[id]
      mesh.position.set(spot.x, heightAt(spot.x, spot.z) + 0.05, spot.z)
      mesh.scale.setScalar(volume.radius)
      material.color.copy(CRUST).lerp(HOT, heat)
      if (material.map && volume.state === 'flowing') {
        const [dx, dz] = MATERIALS.lava.states.flowing.drift
        material.map.offset.set((dx * time * 4) % 1, (dz * time * 4) % 1)
      }
    })
  }

  #drawFires(time: number) {
    const { heightAt } = this.#options
    const { life } = EFFECT_TUNING.fire
    const radius = VOLUMES['fire-patch'].radius
    let flames = 0
    let smoke = 0
    this.fires.fires.forEach((fire, at) => {
      const ground = heightAt(fire.x, fire.z)
      // Grows in a second, dies down over its last four.
      const size = Math.min(1, fire.age + 0.2, (life - fire.age) / 4)
      for (let i = 0; i < FLAMES + SMOKE; i++) {
        const smoking = i >= FLAMES
        const seed = at * 31 + i * 7.3
        const rise = (time * (smoking ? 0.35 : 1.3) + seed * 0.37) % 1
        const spread = radius * (1 - rise * 0.7)
        this.#dummy.position.set(
          fire.x + Math.sin(seed * 2.1 + time * 3) * spread * 0.6,
          ground + (smoking ? 1.8 + rise * 2.6 : rise * 2 * size),
          fire.z + Math.cos(seed * 3.7 + time * 2) * spread * 0.6,
        )
        this.#dummy.rotation.set(0, seed, 0)
        this.#dummy.scale.setScalar(
          Math.max(0, size) * (smoking ? 0.3 + rise * 0.6 : 0.65 * (1 - rise)),
        )
        if (smoking) this.#place(this.#smoke, smoke++)
        else {
          this.#colour.set(FLAME_COLOURS[Math.min(2, Math.floor(rise * 3))])
          this.#flames.setColorAt(flames, this.#colour)
          this.#place(this.#flames, flames++)
        }
      }
    })
    this.#commit(this.#flames, flames)
    this.#commit(this.#smoke, smoke)
    if (this.#flames.instanceColor) {
      this.#flames.instanceColor.needsUpdate = true
    }
  }

  #drawFog(
    viewer: { x: number; z: number },
    sky: EffectsSky,
    wind: { x: number; z: number },
    time: number,
  ) {
    const { seed, heightAt } = this.#options
    const { drift, from, cell } = EFFECT_TUNING.fog
    let count = 0
    if (sky.fog >= from) {
      // The banks ride the wind and come round again cell by cell.
      const carried = (time * drift * sky.wind) % cell
      const ox = wind.x * carried
      const oz = wind.z * carried
      const spots = spotsAround(seed, 'fog', viewer.x - ox, viewer.z - oz)
      const radius = VOLUMES['fog-bank'].radius
      for (const spot of spots.slice(0, BANKS)) {
        const x = spot.x + ox
        const z = spot.z + oz
        for (let i = 0; i < FOG_PUFFS; i++) {
          const a = i * 2.4 + spot.roll * 6
          const px = x + Math.cos(a) * radius * (i / FOG_PUFFS)
          const pz = z + Math.sin(a) * radius * (i / FOG_PUFFS)
          this.#dummy.position.set(px, heightAt(px, pz) + 0.8, pz)
          this.#dummy.rotation.set(0, a, 0)
          this.#dummy.scale.set(radius * 0.6, 1.4 + spot.roll, radius * 0.45)
          this.#place(this.#fog, count++)
        }
      }
    }
    this.#commit(this.#fog, count)
  }

  #own<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(
    owned: T,
  ) {
    this.#owned.push(owned)
    return owned
  }

  #batch(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    capacity: number,
  ) {
    const mesh = new THREE.InstancedMesh(
      geometry,
      this.#own(material),
      capacity,
    )
    mesh.count = 0
    mesh.frustumCulled = false
    this.group.add(mesh)
    return mesh
  }

  #place(mesh: THREE.InstancedMesh, at: number) {
    this.#dummy.updateMatrix()
    mesh.setMatrixAt(at, this.#dummy.matrix)
  }

  #commit(mesh: THREE.InstancedMesh, count: number) {
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }
}
