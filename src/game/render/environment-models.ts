import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { hashSeed } from '../core/rng.js'
import { LIGHT_SOURCES, type LightSource } from '../data/light-sources.ts'
import type { Collider } from '../world/collision/collider.js'
import {
  DAWN,
  DUSK,
  OCCUPIED_PERCENT,
  VEHICLE_PERCENT,
  litSeed,
  switchPhase,
} from '../world/scenario/occupancy.ts'
import type { Side } from '../world/scenario/types.ts'
import { ModelLoader } from './model-loader.js'

/*
 * Which environment model dresses which part of a generated map. Rendering
 * only: colliders stay the generator's boxes and no random number is drawn, so
 * a seed still gives the same map. The variant comes from the structure id.
 */

const CITY = '05-vegetation-trees/'
const HOUSES = '02-buildings-residential-civic/'
const WORKS = '03-buildings-industrial-military/'
const PROPS = '17-environment-props/'
const WRECKS = '36-vehicle-wrecks-abandoned/'
const FURNITURE = '13-furniture/'
const STREET = '12-street-furniture-signage/'

const list = (folder: string, ...slugs: string[]) =>
  slugs.map((slug) => folder + slug)

const TREES: Record<string, string[]> = {
  city: list(
    CITY,
    'oak-tree',
    'maple-tree',
    'poplar-tree',
    'young-tree-sapling',
  ),
  forest: list(CITY, 'oak-tree', 'birch-tree', 'pine-tree', 'spruce-tree'),
  desert: list(CITY, 'dead-tree', 'acacia-tree', 'burnt-tree'),
  plain: list(CITY, 'oak-tree', 'apple-tree', 'willow-tree', 'leafy-bush'),
  snow: list(CITY, 'pine-tree', 'spruce-tree', 'fir-tree', 'tall-pine'),
}
const PALMS = list(CITY, 'palm-tree', 'date-palm')

const PROP_MODELS: Record<string, string[]> = {
  palm: PALMS,
  rock: list(
    '07-rocks-terrain/',
    'large-boulder',
    'medium-boulder',
    'rock-cluster',
    'mossy-boulder',
  ),
  barrel: list(PROPS, 'wooden-barrel', 'metal-barrel', 'rusted-barrel'),
  crate: list(PROPS, 'wooden-crate', 'reinforced-crate'),
  container: ['14-industrial-equipment/shipping-container'],
  wreck: list(WRECKS, 'abandoned-rusted-sedan', 'abandoned-stripped-pickup'),
  lamp: ['12-street-furniture-signage/streetlight'],
  bush: list(CITY, 'leafy-bush', 'dense-bush', 'flowering-bush'),
  car: list('10-vehicles-civilian/', 'sedan', 'hatchback', 'suv', 'taxi'),
  bench: [`${STREET}public-bench`],
  bin: list(STREET, 'litter-bin', 'recycling-bin'),
  hydrant: [`${STREET}fire-hydrant`],
  mailbox: [`${STREET}mailbox`],
  'bus-shelter': [`${STREET}bus-shelter`],
  'traffic-light': [`${STREET}traffic-light`],
  'park-lamp': [`${STREET}decorative-lamppost`],
  floodlight: [`${STREET}floodlight-pole`],
  atm: [`${STREET}atm`],
  'neon-sign': ['38-nightlife-strip-clubs/strip-club-pylon-sign'],
  'burning-barrel': [`${PROPS}burning-barrel`],
  campfire: ['31-parks-playgrounds-sports/camp-site-fire-pit'],
}
const BURNT_WRECKS = list(
  WRECKS,
  'smouldering-car-hulk',
  'exploded-sedan-shell',
)

/** Buildings that cannot be entered are drawn as one model. */
const BUILDING_MODELS: Record<string, string[]> = {
  hospital: [`${HOUSES}hospital-building`],
  clinic: [`${HOUSES}clinic`],
  'police-station': [`${HOUSES}police-station`],
  house: list(HOUSES, 'single-storey-house', 'two-storey-house'),
  cottage: [`${HOUSES}detached-cottage`],
  supermarket: [`${HOUSES}supermarket`],
  'apartment-block': [`${HOUSES}low-rise-apartment-block`],
  warehouse: list(WORKS, 'warehouse-building', 'port-warehouse'),
  hangar: [`${WORKS}warehouse-building`],
  'water-tower': [`${WORKS}water-tower`],
  factory: [`${WORKS}factory-hall`],
  bunker: [`${WORKS}concrete-command-bunker`],
  tower: [`${HOUSES}high-rise-apartment-tower`],
  'office-building': [`${HOUSES}office-building`],
  'office-tower': [`${HOUSES}office-tower`],
  bank: [`${HOUSES}bank-building`],
  hotel: [`${HOUSES}hotel-building`],
  'corner-shop': [`${HOUSES}corner-shop`],
  bakery: [`${HOUSES}bakery`],
  cafe: [`${HOUSES}cafe-building`],
  restaurant: [`${HOUSES}restaurant-building`],
  bar: [`${HOUSES}bar-building`],
  cinema: [`${HOUSES}cinema`],
  library: [`${HOUSES}library`],
  'post-office': [`${HOUSES}post-office`],
  'two-storey-house': [`${HOUSES}two-storey-house`],
  townhouse: [`${HOUSES}terraced-townhouse`],
  'semi-house': [`${HOUSES}semi-detached-house`],
  farmhouse: [`${HOUSES}country-farmhouse`],
  barn: [`${HOUSES}wooden-barn`],
  cabin: [`${HOUSES}holiday-cabin`],
  church: [`${HOUSES}church`],
  'repair-garage': [`${HOUSES}repair-garage`],
}

/** Furniture model of an enterable building, by the height of its box. */
const FURNITURE_MODELS: readonly {
  height: number
  models: string[]
  medical?: string[]
}[] = [
  {
    height: 0.6,
    models: list(FURNITURE, 'single-bed', 'bunk-bed'),
    medical: [`${FURNITURE}medical-bed`],
  },
  { height: 0.8, models: list(FURNITURE, 'wooden-table', 'office-desk') },
  { height: 0.9, models: [`${FURNITURE}kitchen-counter`] },
  { height: 0.95, models: list(FURNITURE, 'sofa', 'leather-sofa') },
  { height: 1.05, models: list(FURNITURE, 'wooden-chair', 'office-chair') },
  { height: 1.75, models: [`${FURNITURE}fridge`] },
  { height: 2.05, models: list(FURNITURE, 'wardrobe', 'metal-locker') },
  { height: 1.9, models: list(FURNITURE, 'shelf-unit', 'bookshelf') },
  { height: 1.2, models: [`${PROPS}wooden-crate`] },
  { height: 1.6, models: [`${FURNITURE}floor-lamp`] },
  { height: 1.4, models: [`${FURNITURE}television-set`] },
  { height: 1.85, models: [`${FURNITURE}vending-machine`] },
]

const MEDICAL = new Set(['hospital', 'clinic'])
/** Rotation that turns a model front (`-z`) towards a side of the map. */
const YAW: Record<Side, number> = {
  n: 0,
  w: Math.PI / 2,
  s: Math.PI,
  e: -Math.PI / 2,
}
/** Props kept at the size they were modelled; the rest is fitted to its box. */
const NATURAL = new Set([
  'tree',
  'palm',
  'lamp',
  'park-lamp',
  'floodlight',
  'burning-barrel',
  'campfire',
])
/** Natural size too, turned along the street; the value fixes the model axis. */
const ALIGNED: Record<string, number> = {
  car: Math.PI / 2,
  bench: 0,
  bin: 0,
  hydrant: 0,
  mailbox: 0,
  'bus-shelter': 0,
  'traffic-light': 0,
  atm: 0,
  'neon-sign': 0,
}

export interface Placed {
  /** `<category>/<slug>` of the environment manifest. */
  model: string
  /** Ground position of the model. */
  x: number
  y: number
  z: number
  yaw: number
  /** Box the model is stretched into, or null for its own size. */
  size: readonly [number, number, number] | null
  burnt: boolean
  /** 0 when no one left a light on: see `litSeed`. */
  lit: number
  /** When its lights switch: see `switchPhase`. */
  phase: number
  /** Colliders the model stands for. */
  colliders: readonly Collider[]
}

interface Dressed {
  id: string
  definitionId: string
  colliders: readonly Collider[]
  metadata: Readonly<Record<string, unknown>>
}

const pick = (options: readonly string[], key: string) =>
  options[hashSeed(key) % options.length]

function fitted(
  model: string,
  colliders: readonly Collider[],
  yaw: number,
  burnt: boolean,
): Placed {
  const min = (get: (c: Collider) => number) => Math.min(...colliders.map(get))
  const max = (get: (c: Collider) => number) => Math.max(...colliders.map(get))
  const [x0, x1] = [min((c) => c.minx), max((c) => c.maxx)]
  const [y0, y1] = [min((c) => c.miny), max((c) => c.maxy)]
  const [z0, z1] = [min((c) => c.minz), max((c) => c.maxz)]
  return {
    model,
    x: (x0 + x1) / 2,
    y: y0,
    z: (z0 + z1) / 2,
    yaw,
    size: [x1 - x0, y1 - y0, z1 - z0],
    burnt,
    lit: 0,
    phase: 0,
    colliders,
  }
}

/** Every model to draw on a map of `biome`. */
export function planModels(
  structures: readonly Dressed[],
  biome: string,
): Placed[] {
  const placed: Placed[] = []
  for (const { id, definitionId, colliders, metadata } of structures) {
    const burnt = metadata.condition === 'burnt'
    const trees = definitionId === 'tree'
    const props = trees
      ? (TREES[biome] ?? PALMS)
      : definitionId === 'rock' && biome === 'snow'
        ? ['07-rocks-terrain/snow-capped-rock']
        : definitionId === 'wreck' && burnt
          ? BURNT_WRECKS
          : PROP_MODELS[definitionId]
    if (props) {
      const model = pick(props, id)
      const aligned = ALIGNED[definitionId]
      if (trees || NATURAL.has(definitionId) || aligned !== undefined) {
        const [c] = colliders
        placed.push({
          model,
          x: (c.minx + c.maxx) / 2,
          y: c.miny,
          z: (c.minz + c.maxz) / 2,
          yaw:
            aligned === undefined
              ? ((hashSeed(id) % 360) * Math.PI) / 180
              : aligned + Number(metadata.yaw ?? 0),
          size: null,
          burnt,
          lit: burnt ? 0 : litSeed(id, VEHICLE_PERCENT),
          phase: switchPhase(id),
          colliders,
        })
      } else {
        const turn = hashSeed(id) % 2 ? Math.PI : 0
        placed.push({
          ...fitted(model, colliders, turn, burnt),
          phase: switchPhase(id),
        })
      }
      continue
    }

    const building = BUILDING_MODELS[definitionId]
    if (metadata.open) {
      colliders.forEach((c, index) => {
        if (c.kind !== 'furniture') return
        const piece = FURNITURE_MODELS.find(
          (entry) => Math.abs(c.maxy - c.miny - entry.height) < 0.02,
        )
        if (!piece) return
        const models =
          (MEDICAL.has(definitionId) && piece.medical) || piece.models
        // Furniture is modelled wider than deep, beds the other way round.
        const wide = c.maxx - c.minx >= c.maxz - c.minz
        const yaw = wide === piece.height > 0.6 ? 0 : Math.PI / 2
        const key = `${id}:${index}`
        placed.push({
          ...fitted(pick(models, key), [c], yaw, burnt),
          phase: switchPhase(key),
        })
      })
    } else if (building && metadata.condition !== 'ruined') {
      // A ruined block keeps its broken boxes: a whole model would hide them.
      const body = colliders.filter((c) => c.kind !== 'board')
      placed.push({
        ...fitted(
          pick(building, id),
          body,
          YAW[metadata.side as Side] ?? 0,
          burnt,
        ),
        lit: burnt ? 0 : litSeed(id, OCCUPIED_PERCENT),
        phase: switchPhase(id),
        colliders,
      })
    }
  }
  return placed
}

export interface Model {
  geometry: THREE.BufferGeometry
  material: THREE.Material
}

/** Shared by every foliage material; the game sets it each frame. */
export const WIND = { time: { value: 0 }, strength: { value: 0 } }

/** Bends what grows, more the higher above its foot. */
function swaying(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = WIND.time
    shader.uniforms.windStrength = WIND.strength
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float windTime;
         uniform float windStrength;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float phase = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;
         float bend = max(position.y - 1.0, 0.0) * 0.03 * windStrength;
         transformed.x += sin(windTime * 1.7 + phase) * bend + bend * 0.6;
         transformed.z += cos(windTime * 1.3 + phase) * bend * 0.5;`,
      )
  }
  material.customProgramCacheKey = () => 'swaying'
  return material
}

/** Time of day, 0 to 24; the game sets it each frame. */
export const GLOW = { hour: { value: 12 } }

/**
 * Value of the `glow` attribute of a vertex. `flame` burns day and night;
 * `parked`, `left` and `right` are vehicle lights, only on the instances
 * that are `lit`, and each of those has one side on, or both.
 */
export const GLOW_CODE = Object.freeze({
  dark: 0,
  /** First of the swinging spots; each one adds `SPOT_STEP`. */
  spot: 0.1,
  chase: 0.75,
  lamp: 1,
  flame: 1.25,
  left: 2,
  parked: 2.1,
  right: 2.2,
})
/** Metres off the middle from which a vehicle light belongs to one side. */
const SIDE = 0.15
/** Parts whose bulbs light one after the other. */
const CHASING = new Set(['bulbs', 'border'])
/** Stage spots: width of one head, how many there are, height they hang from. */
const SPOT_PITCH = 0.93
const SPOT_COUNT = 6
const SPOT_STEP = 0.05
const SPOT_PIVOT = 3.7
/** Panes: `lit` instances only, and not all of them. Plus a share below 1. */
const PANE = 3
/** Side in metres of the cells that switch panes on together. */
const PANE_CELL = 1.2
/** Vertices of one Blockbench cube. */
const CUBE = 24
const PANE_COLOR = 0xffc98a

/** How a lamp cube centred `x` metres off the middle of its model shines. */
export function glowCode(kind: string, x: number, part = ''): number {
  if (part === 'spots') {
    const head = Math.floor(x / SPOT_PITCH + SPOT_COUNT / 2)
    const clamped = Math.min(Math.max(head, 0), SPOT_COUNT - 1)
    return GLOW_CODE.spot + clamped * SPOT_STEP
  }
  if (CHASING.has(part)) return GLOW_CODE.chase
  if (kind === 'fire' || kind === 'candle') return GLOW_CODE.flame
  if (kind !== 'vehicle') return GLOW_CODE.lamp
  if (x < -SIDE) return GLOW_CODE.left
  return x > SIDE ? GLOW_CODE.right : GLOW_CODE.parked
}

/** Marks each vertex of a part with the way it shines. */
function glowOf(
  geometry: THREE.BufferGeometry,
  part: string,
  source: LightSource | undefined,
) {
  const name = part.replace(/[-_ ]?\d+$/, '')
  const lamp = source?.lamps.includes(name)
  const pane = source?.windows.includes(name)
  const position = geometry.getAttribute('position')
  const glow = new Float32Array(position.count).fill(GLOW_CODE.dark)
  for (let at = 0; lamp && at < position.count; at += CUBE) {
    let x = 0
    for (let i = at; i < at + CUBE; i++) x += position.getX(i) / CUBE
    glow.fill(glowCode(source!.kind, x, name), at, at + CUBE)
  }
  for (let at = 0; pane && at < position.count; at += CUBE) {
    const cell = [position.getX(at), position.getY(at), position.getZ(at)].map(
      (value) => Math.round(value / PANE_CELL),
    )
    const share = (hashSeed(cell.join(':')) % 1000) / 1000
    glow.fill(PANE + share * 0.9, at, at + CUBE)
  }
  geometry.setAttribute('glow', new THREE.BufferAttribute(glow, 1))
}

/** Lets the marked parts shine at night, on top of what already bends them. */
function glowing(material: THREE.Material, source: LightSource) {
  const bend = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    bend(shader, renderer)
    shader.uniforms.lampHour = GLOW.hour
    shader.uniforms.lampTime = WIND.time
    shader.uniforms.lampColor = { value: new THREE.Color(source.color) }
    shader.uniforms.paneColor = { value: new THREE.Color(PANE_COLOR) }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         attribute float glow;
         attribute float lit;
         attribute float phase;
         uniform float lampHour;
         uniform float lampTime;
         varying float vLamp;
         varying float vPane;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float switched = max(
           step(${DUSK.from.toFixed(2)} + ${DUSK.spread.toFixed(2)} * phase, lampHour),
           1.0 - step(${DAWN.from.toFixed(2)} + ${DAWN.spread.toFixed(2)} * phase, lampHour)
         );
         float on = step(0.001, lit);
         // 0 left light only, 1 right only, 2 both.
         float side = floor(fract(lit * 5.3) * 3.0);
         float sideOn = glow < 2.05 ? step(0.5, abs(side - 1.0))
           : glow > 2.15 ? step(0.5, side) : 1.0;
         vLamp = glow > 2.5 ? 0.0 : glow > 1.5 ? on * sideOn : step(0.05, glow);
         vPane = glow > 2.5 ? on * step(fract(glow * 7.31 + lit * 13.7), 0.6) : 0.0;
         float flame = step(1.1, glow) * step(glow, 1.4);
         float wave = position.x * 9.0 + position.z * 7.0 + phase * 40.0;
         transformed.x += flame * 0.04 * sin(lampTime * 9.0 + wave);
         transformed.y += flame * 0.07 * sin(lampTime * 13.0 + wave * 1.7);
         float flicker = 0.75 + 0.25 * sin(lampTime * 11.0 + wave) * sin(lampTime * 7.0 + phase);
         vLamp *= mix(switched, flicker, flame) * step(-0.5, lit);
         // Bulbs round a frame run one after the other.
         float chase = step(0.6, glow) * step(glow, 0.9);
         float run = step(0.0, sin(lampTime * 6.0 - (position.x + position.y) * 7.0));
         vLamp *= mix(1.0, 0.15 + 0.85 * run, chase);
         // Each stage spot tips back and forth under the truss while on.
         float spot = step(0.05, glow) * step(glow, 0.45);
         float tip = spot * switched * 0.6 * sin(lampTime * 0.9 + glow * 40.0);
         vec2 arm = transformed.yz - vec2(${SPOT_PIVOT.toFixed(2)}, 0.0);
         transformed.y += spot * (arm.x * cos(tip) - arm.y * sin(tip) - arm.x);
         transformed.z += spot * (arm.x * sin(tip) + arm.y * cos(tip) - arm.y);
         vPane *= switched;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 lampColor;
         uniform vec3 paneColor;
         varying float vLamp;
         varying float vPane;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += (
           vLamp * (diffuseColor.rgb * (1.0 + lampColor) + lampColor * 0.15) +
           vPane * paneColor * (0.3 + diffuseColor.rgb)
         );`,
      )
  }
  material.customProgramCacheKey = () => `glowing:${key}`
  return material
}

/** One geometry and one material out of a loaded glTF scene. */
function flatten(
  scene: THREE.Object3D,
  grows: boolean,
  light: LightSource | undefined,
): Model {
  const geometries: THREE.BufferGeometry[] = []
  let source: THREE.MeshStandardMaterial | null = null
  scene.updateMatrixWorld(true)
  scene.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const part = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    if (light) glowOf(part, mesh.name, light)
    geometries.push(part)
    source ??= mesh.material as THREE.MeshStandardMaterial
  })
  const geometry = mergeGeometries(geometries)
  for (const part of geometries) part.dispose()
  if (!geometry || !source) throw new Error('Unsupported environment model')
  const { map, alphaTest, side, color } = source as THREE.MeshStandardMaterial
  const material = new THREE.MeshLambertMaterial({
    map,
    alphaTest,
    side,
    color,
  })
  const bent = grows ? swaying(material) : material
  return { geometry, material: light ? glowing(bent, light) : bent }
}

/** Loads each model once; the cache lives as long as the game. */
export function createModelSource(loader = new ModelLoader()) {
  const cache = new Map<string, Promise<Model>>()
  return (id: string): Promise<Model> => {
    let model = cache.get(id)
    if (!model) {
      model = loader
        .load(`/assets/models/environment/${id}.glb`)
        .then((gltf) =>
          flatten(
            gltf.scene as THREE.Object3D,
            id.startsWith(CITY),
            LIGHT_SOURCES[id],
          ),
        )
      cache.set(id, model)
    }
    return model
  }
}

const UP = new THREE.Vector3(0, 1, 0)

/** Matrix that puts `model` at its place, stretched into its box if it has one. */
export function placement(model: Model, at: Placed): THREE.Matrix4 {
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion().setFromAxisAngle(UP, at.yaw)
  const position = new THREE.Vector3(at.x, at.y, at.z)
  if (!at.size)
    return matrix.compose(position, turn, new THREE.Vector3(1, 1, 1))

  model.geometry.computeBoundingBox()
  const box = model.geometry.boundingBox!
  const own = box.getSize(new THREE.Vector3())
  const [width, height, depth] = at.size
  // A quarter turn swaps which side of the model runs along `x`.
  const quarter = Math.abs(Math.sin(at.yaw)) > 0.5
  const scale = new THREE.Vector3(
    (quarter ? depth : width) / own.x,
    height / own.y,
    (quarter ? width : depth) / own.z,
  )
  const centre = box.getCenter(new THREE.Vector3())
  centre.y = box.min.y
  return matrix
    .compose(position, turn, scale)
    .multiply(
      new THREE.Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z),
    )
}
