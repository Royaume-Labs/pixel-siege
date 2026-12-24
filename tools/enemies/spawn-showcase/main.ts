/*
 * Developer page: every monster entrance, one scene after the other, drawn by
 * the game's own `EnemyView`. The clock is stepped by the recorder, see
 * `tools/enemies/record-spawns.ts`.
 */
import * as THREE from 'three'

import {
  SPAWN_DURATIONS,
  spawnStyleOf,
  type SpawnStyle,
} from '../../../src/game/data/spawn-styles.ts'
import { MEGA_BOSSES } from '../../../src/game/data/mega-bosses.ts'
import { BossAuraView } from '../../../src/game/render/boss-aura-view.ts'
import {
  EnemyView,
  type EnemyViewSource,
} from '../../../src/game/render/enemy-view.ts'
import {
  ModelLoader,
  type GltfResource,
} from '../../../src/game/render/model-loader.ts'
import { STRIKE_AT } from '../../../src/game/render/spawn-effects.ts'
import { createEnemyRegistry } from '../../../src/game/systems/enemies/enemy-registry.ts'

const WIDTH = 1280
const HEIGHT = 720
export const FPS = 30
/** Seconds each scene holds once everyone has arrived. */
const HOLD = 1.1

interface Scene {
  title: string
  detail: string
  kinds: string[]
  boss?: boolean
}

const SCENES: Scene[] = [
  {
    title: 'Sortie du sol',
    detail: 'Les mains d’abord, puis ils poussent sur leurs bras',
    kinds: ['shambler', 'farmer', 'office-worker'],
  },
  {
    title: 'Mini-portail',
    detail: 'Mutants et élémentaires',
    kinds: ['burning-one', 'necromancer', 'electric-one'],
  },
  {
    title: 'Brèche',
    detail: 'Pillards et soldats traversent un portail',
    kinds: ['raider-rifleman', 'riot-officer', 'sniper'],
  },
  {
    title: 'Chute sur fil de soie',
    detail: 'Araignées : la toile reste accrochée au ciel',
    kinds: ['spiderling', 'giant-spider', 'spiderling'],
  },
  {
    title: 'Chute du ciel',
    detail: 'Colosses, avec cratère et onde de choc',
    kinds: ['bear', 'hulk', 'silverback'],
  },
  {
    title: 'Rayon de téléportation',
    detail: 'Machines',
    kinds: ['security-robot', 'sentry-turret', 'saw-bot'],
  },
  {
    title: 'Plongeon depuis une faille',
    detail: 'Volants',
    kinds: ['vulture', 'drone', 'bat-swarm'],
  },
  {
    title: 'Fumée',
    detail: 'Spectres et ombres',
    kinds: ['smoke-wraith', 'shadow', 'wailing-bride'],
  },
  {
    title: 'Fouisseurs',
    detail: 'Ils crèvent la terre',
    kinds: ['snake', 'sand-burrower', 'giant-centipede'],
  },
  {
    title: 'Flaque',
    detail: 'Créatures marines et cracheurs',
    kinds: ['drowned-one', 'giant-crab', 'giant-toad'],
  },
  {
    title: 'Bond',
    detail: 'Bêtes',
    kinds: ['hound', 'alpha-hound', 'boar'],
  },
  ...Object.entries(MEGA_BOSSES).map(([kind, boss], index) => ({
    title: `Méga boss : ${boss.label}`,
    detail: `Vague ${(index + 1) * 10}, éclair à sa couleur, puis ses petits`,
    kinds: [kind],
    boss: true,
  })),
]

const registry = createEnemyRegistry()
const loader = new ModelLoader()
const models = new Map<string, Promise<GltfResource>>()
const sizes = new Map<string, THREE.Vector3>()

function load(kind: string) {
  let model = models.get(kind)
  if (!model) {
    model = loader.load(`/assets/models/enemies/${kind}.glb`)
    models.set(kind, model)
  }
  return model
}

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
scene.fog = new THREE.Fog(0x6f8fb8, 60, 200)
scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x55503f, 1.5))
const sun = new THREE.DirectionalLight(0xfff2d8, 1.8)
sun.position.set(-8, 18, -12)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, {
  left: -16,
  right: 16,
  top: 16,
  bottom: -16,
})
scene.add(sun)

// Checkered ground, so that movement and holes read well.
const tile = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
for (const [parity, colour] of [0x5d7a45, 0x58733f].entries()) {
  const tiles = new THREE.InstancedMesh(
    tile,
    new THREE.MeshLambertMaterial({ color: colour }),
    1800,
  )
  const matrix = new THREE.Matrix4()
  let index = 0
  for (let x = -30; x < 30; x++) {
    for (let z = -30; z < 30; z++) {
      if ((x + z + 60) % 2 === parity) {
        tiles.setMatrixAt(index++, matrix.setPosition(x * 2, 0, z * 2))
      }
    }
  }
  tiles.receiveShadow = true
  scene.add(tiles)
}

const camera = new THREE.PerspectiveCamera(45, WIDTH / HEIGHT, 0.1, 400)

interface Actor {
  source: EnemyViewSource
  from: number
}

function actor(kind: string, id: number, x: number, z: number, from: number) {
  const size = sizes.get(kind)!
  const style = spawnStyleOf(kind)
  const definition = registry.ids().includes(kind)
    ? registry.get(kind)
    : { radius: size.x / 2, height: size.y, col: 0x888888, eye: 0xffffff }
  const duration = SPAWN_DURATIONS[style as SpawnStyle]
  const flying = style === 'swoop' || kind === 'sky-reaper'
  const source: EnemyViewSource = {
    id,
    kind,
    alive: true,
    hp: 100,
    maxHp: 100,
    position: { x, y: flying ? 1.4 : 0, z },
    yaw: 0,
    radius: Math.min(definition.radius, size.x / 2 + 0.2),
    height: size.y,
    spawnT: duration,
    spawnDuration: duration,
    attackCd: 1,
    fireCd: 1,
    definition: definition as EnemyViewSource['definition'],
  }
  return { source, from }
}

function cast(current: Scene) {
  if (!current.boss) {
    const gap = Math.max(
      2.2,
      ...current.kinds.map((kind) => sizes.get(kind)!.x + 1),
    )
    // Staggered so that each entrance can be followed.
    return current.kinds.map((kind, i) =>
      actor(kind, i + 1, (1 - i) * gap, i === 1 ? 0.6 : 0, i * 0.25),
    )
  }
  const [kind] = current.kinds
  const reach = sizes.get(kind)!.x / 2 + 1.6
  return [
    actor(kind, 1, 0, 0, 0.1),
    ...[-1.35, -0.75, 0.75, 1.35].map((angle, i) =>
      actor(
        `${kind}-spawn`,
        i + 2,
        Math.sin(angle) * (reach + 1),
        -Math.cos(angle) * (reach + 0.4),
        SPAWN_DURATIONS.lightning + 0.1 + i * 0.12,
      ),
    ),
  ]
}

let index = -1
let time = 0
let length = 0
let actors: Actor[] = []
let view: EnemyView | null = null
let aura: BossAuraView | null = null

function open(next: number) {
  index = next
  view?.dispose()
  aura?.dispose()
  const current = SCENES[index]
  view = new EnemyView({ load, heightAt: () => 0 })
  aura = new BossAuraView()
  scene.add(view.group, aura.group)
  actors = cast(current)
  time = 0
  length =
    Math.max(...actors.map(({ from, source }) => from + source.spawnDuration)) +
    HOLD
}

/** Frames the scene, with a slow drift. */
function film(current: Scene) {
  const t = time / length
  const tallest = Math.max(...current.kinds.map((k) => sizes.get(k)!.y))
  const style = spawnStyleOf(current.kinds[0])
  const high = style === 'web' || style === 'sky-drop' || style === 'swoop'
  const wide = Math.max(
    ...actors.map((a) => Math.abs(a.source.position.x)),
    tallest,
  )
  const far = current.boss
    ? tallest * 2.1 + 4.5
    : Math.max(5.5, wide * 1.35 + tallest) + (high ? 3.5 : 0)
  const angle = -0.35 + t * 0.5
  // Monsters face -Z, so the camera stands there.
  camera.position.set(
    Math.sin(angle) * far,
    tallest * 0.75 + (high ? 1.2 : 1.8),
    -Math.cos(angle) * far,
  )
  camera.lookAt(0, tallest * 0.3 + (high ? 2.4 : 0), 0)
}

function caption(current: Scene) {
  paper.drawImage(renderer.domElement, 0, 0)
  paper.fillStyle = 'rgba(0, 0, 0, 0.6)'
  paper.fillRect(0, HEIGHT - 110, WIDTH, 110)
  paper.fillStyle = current.boss
    ? `#${MEGA_BOSSES[current.kinds[0]].boss.aura.toString(16).padStart(6, '0')}`
    : '#ffd447'
  paper.font = 'bold 40px sans-serif'
  paper.fillText(current.title, 36, HEIGHT - 60)
  paper.fillStyle = '#fff'
  paper.font = '26px sans-serif'
  paper.fillText(current.detail, 36, HEIGHT - 22)
}

/** Advances by one frame; `null` once every scene has played. */
async function step() {
  if (index < 0 || time >= length) {
    if (index + 1 >= SCENES.length) return null
    open(index + 1)
  }
  const dt = 1 / FPS
  time += dt
  const current = SCENES[index]
  const present = actors.filter((a) => time >= a.from).map((a) => a.source)
  // Dusk for the bosses, their lightning reads better.
  const air = current.boss ? 0x232c48 : 0x6f8fb8
  ;(scene.background as THREE.Color).set(air)
  ;(scene.fog as THREE.Fog).color.set(air)
  view!.update(dt, present)
  // Let the freshly requested models attach.
  await Promise.all(present.map((source) => load(source.kind)))
  aura!.update(
    dt,
    present
      .filter(
        (s) =>
          s.definition.boss && s.spawnT < s.spawnDuration * (1 - STRIKE_AT),
      )
      .map((s) => ({ ...s, stage: 0 })) as never,
  )
  for (const source of present) source.spawnT = Math.max(0, source.spawnT - dt)
  film(current)
  renderer.render(scene, camera)
  caption(current)
  return index
}

async function prepare() {
  for (const current of SCENES) {
    const kinds = current.boss
      ? [current.kinds[0], `${current.kinds[0]}-spawn`]
      : current.kinds
    for (const kind of kinds) {
      const gltf = await load(kind)
      sizes.set(
        kind,
        new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()),
      )
    }
  }
}

Object.assign(window, {
  showcase: {
    ready: prepare(),
    step,
    frame: () => output.toDataURL('image/jpeg', 0.92),
  },
})
