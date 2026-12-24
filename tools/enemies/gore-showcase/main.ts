/*
 * Developer page: a zombie taken apart, one scene per wound. The shots go
 * through the real `Enemy` rules and are drawn by the game's own `EnemyView`.
 * The clock is stepped by the recorder, see `tools/enemies/record-gore.ts`.
 */
import * as THREE from 'three'

import { EventBus } from '../../../src/game/core/event-bus.ts'
import { EnemyView } from '../../../src/game/render/enemy-view.ts'
import {
  ModelLoader,
  type GltfResource,
} from '../../../src/game/render/model-loader.ts'
import { createEnemyRegistry } from '../../../src/game/systems/enemies/enemy-registry.ts'

const WIDTH = 1280
const HEIGHT = 720
const FPS = 30
const KIND = 'shambler'
const LENGTH = 3.6
const START = -5

interface Shot {
  at: number
  /** Point aimed at, in the body frame: right of the zombie and height. */
  aims: [number, number][]
  damage: number
}

const blast = (x: number, y: number): [number, number][] => [
  [x, y],
  [x + 0.04, y + 0.05],
  [x - 0.04, y - 0.04],
  [x + 0.03, y - 0.06],
  [x - 0.05, y + 0.04],
]

const SCENES: { title: string; detail: string; shots: Shot[] }[] = [
  {
    title: 'Tir à la tête',
    detail: 'La tête explose, le corps court encore puis tombe en avant',
    shots: [{ at: 1.2, aims: blast(0, 1.62), damage: 14 }],
  },
  {
    title: 'Tir au bras',
    detail: 'Le bras part, le buste pivote, puis il reprend sa course',
    shots: [{ at: 1.1, aims: blast(0.3, 1.15), damage: 12 }],
  },
  {
    title: 'Tir au ventre',
    detail: 'Des morceaux sautent et laissent des trous',
    shots: [
      { at: 0.9, aims: blast(0.08, 1.05), damage: 7 },
      { at: 1.8, aims: blast(-0.08, 1.25), damage: 7 },
    ],
  },
  {
    title: 'Tir aux jambes',
    detail: 'Il tombe et continue en rampant',
    shots: [{ at: 1, aims: blast(0.08, 0.5), damage: 12 }],
  },
]

const registry = createEnemyRegistry()
const loader = new ModelLoader()
let model: Promise<GltfResource> | null = null
const load = () => (model ??= loader.load(`/assets/models/enemies/${KIND}.glb`))

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(WIDTH, HEIGHT)
renderer.shadowMap.enabled = true
const output = document.createElement('canvas')
output.width = WIDTH
output.height = HEIGHT
document.body.append(output)
const paper = output.getContext('2d')!

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x6f8fb8)
scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x55503f, 1.5))
const sun = new THREE.DirectionalLight(0xfff2d8, 1.8)
sun.position.set(-6, 14, 8)
sun.castShadow = true
scene.add(sun)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0x8a8a7a }),
)
ground.receiveShadow = true
scene.add(ground, new THREE.GridHelper(80, 40, 0x6a6a5a, 0x76766a))
const camera = new THREE.PerspectiveCamera(42, WIDTH / HEIGHT, 0.1, 200)

let index = -1
let time = 0
let view: EnemyView
let zombie: ReturnType<typeof registry.create>
const fired = new Set<Shot>()

function open(next: number) {
  index = next
  view?.dispose()
  view = new EnemyView({ load, heightAt: () => 0 })
  scene.add(view.group)
  zombie = registry.create(KIND, {
    id: next + 1,
    position: { x: 0, y: 0, z: START },
    difficulty: { hp: 1, dmg: 1, speed: 1 },
    wave: 1,
    events: new EventBus(),
    random: () => 0.5,
  })
  zombie.spawnT = 0
  // It runs at the camera: facing +Z.
  zombie.yaw = Math.PI
  time = 0
  fired.clear()
}

/** One blast, pellet by pellet, through the rules of the game. */
function shoot(shot: Shot) {
  const source = {}
  const origin = { x: 0.6, y: 1.6, z: zombie.position.z + 4 }
  for (const [right, height] of shot.aims) {
    // The zombie faces +Z, so its right is -X.
    const direction = new THREE.Vector3(
      zombie.position.x - right,
      height * (zombie.wounds?.legs ? 0.4 : 1),
      zombie.position.z,
    )
      .sub(origin as THREE.Vector3)
      .normalize()
    const hit = zombie.locateHit(origin, direction)
    if (!hit || !zombie.alive) continue
    const dealt = zombie.isAttacked(shot.damage * hit.factor)
    zombie.wound(hit, dealt, source)
  }
}

async function step() {
  if (index < 0 || time >= LENGTH) {
    if (index + 1 >= SCENES.length) return null
    open(index + 1)
    await load()
  }
  const dt = 1 / FPS
  time += dt
  const current = SCENES[index]
  view.update(dt, zombie.alive ? [zombie] : [])
  await load()
  for (const shot of current.shots) {
    if (time < shot.at || fired.has(shot)) continue
    fired.add(shot)
    shoot(shot)
  }
  if (zombie.alive) zombie.position.z += zombie.speed * dt
  if (index === 0) {
    // Fixed and from the side, to hold the whole run and the fall.
    camera.position.set(5.2, 2.4, 0.2)
    camera.lookAt(0, 0.7, -0.8)
  } else {
    const follow = Math.min(zombie.position.z, 0)
    camera.position.set(2.7, 2.1, follow + 3.7)
    camera.lookAt(0, 0.8, follow)
  }
  renderer.render(scene, camera)
  paper.drawImage(renderer.domElement, 0, 0)
  paper.fillStyle = 'rgba(0, 0, 0, 0.6)'
  paper.fillRect(0, HEIGHT - 100, WIDTH, 100)
  paper.fillStyle = '#ffd447'
  paper.font = 'bold 38px sans-serif'
  paper.fillText(current.title, 36, HEIGHT - 56)
  paper.fillStyle = '#fff'
  paper.font = '24px sans-serif'
  paper.fillText(current.detail, 36, HEIGHT - 20)
  return index
}

Object.assign(window, {
  showcase: {
    ready: load(),
    step,
    frame: () => output.toDataURL('image/jpeg', 0.9),
  },
})
