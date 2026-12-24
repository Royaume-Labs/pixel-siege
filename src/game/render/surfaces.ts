import * as THREE from 'three'

/*
 * Which catalogue texture covers the ground, the roads and the boxes of a map.
 * Textures are projected from world position, so a 40 m wall and a 1 m step
 * show pixels of the same size.
 */

const TERRAIN = '01-terrain/'
const MASONRY = '02-concrete-masonry/'
const METAL = '04-metals/'
const ROADS = '05-roads-urban/'
const WATER = '12-water-liquids/'

/** Two textures mixed by noise, and the road surface, of each biome. */
export const GROUNDS: Record<
  string,
  { ground: [string, string]; road: string }
> = {
  city: {
    ground: [`${ROADS}concrete-sidewalk`, `${ROADS}urban-paving-slabs`],
    road: `${ROADS}old-asphalt`,
  },
  forest: {
    ground: [`${TERRAIN}forest-floor`, `${TERRAIN}dark-grass`],
    road: `${ROADS}dusty-road`,
  },
  plain: {
    ground: [`${TERRAIN}green-grass`, `${TERRAIN}dry-grass`],
    road: `${ROADS}dusty-road`,
  },
  desert: {
    ground: [`${TERRAIN}desert-ground`, `${TERRAIN}light-sand`],
    road: `${ROADS}dusty-road`,
  },
  coast: {
    ground: [`${TERRAIN}light-sand`, `${TERRAIN}dark-sand`],
    road: `${ROADS}repaired-asphalt`,
  },
  island: {
    ground: [`${TERRAIN}light-sand`, `${TERRAIN}green-grass`],
    road: `${ROADS}dusty-road`,
  },
  snow: {
    ground: [`${TERRAIN}fresh-snow`, `${TERRAIN}snow-covered-ground`],
    road: `${ROADS}snowy-road`,
  },
}

/** Texture of a box by collider or decor kind; others keep a flat colour. */
export const BOXES: Record<string, string> = {
  wall: `${MASONRY}wall-render`,
  sidewalk: `${ROADS}concrete-sidewalk`,
  'wall-burnt': `${MASONRY}burnt-concrete`,
  'wall-ruined': `${MASONRY}destroyed-brick`,
  roof: `${METAL}corrugated-sheet`,
  board: '03-wood/pallet-wood',
  platform: `${MASONRY}grey-concrete`,
  tunnel: `${MASONRY}reinforced-concrete`,
  'train-floor': `${METAL}anti-slip-plate`,
  'train-roof': `${METAL}corrugated-sheet`,
  'train-crate': '03-wood/plywood',
  train: `${METAL}painted-steel`,
  'train-door': `${METAL}scratched-steel`,
  locomotive: `${METAL}dark-steel`,
  sleeper: '03-wood/weathered-wood',
  rail: `${METAL}rusted-steel`,
  earth: `${TERRAIN}natural-soil`,
}

export const PATH_TEXTURE = `${TERRAIN}natural-soil`
export const SEA_TEXTURE = `${WATER}seawater`
export const LAKE_TEXTURE = `${WATER}clear-water`

/** Metres covered by one texture. */
const TILE = 4

export function createTextureSource(loader = new THREE.TextureLoader()) {
  const cache = new Map<string, THREE.Texture>()
  return (name: string): THREE.Texture => {
    let texture = cache.get(name)
    if (!texture) {
      texture = loader.load(`/assets/textures/${name}.png`)
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.magFilter = THREE.NearestFilter
      texture.colorSpace = THREE.SRGBColorSpace
      cache.set(name, texture)
    }
    return texture
  }
}

/**
 * Makes `material` sample `texture` by world position. With a second texture,
 * the `blend` vertex attribute mixes the two.
 */
export function worldTextured<T extends THREE.Material>(
  material: T,
  texture: THREE.Texture,
  second?: THREE.Texture,
  /** Offset of the texture, moved by the caller to make a surface flow. */
  drift = new THREE.Vector2(),
): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.drift = { value: drift }
    shader.uniforms.surface = { value: texture }
    shader.uniforms.surfaceB = { value: second ?? texture }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         ${second ? 'attribute float blend;' : ''}
         varying vec3 vSurface;
         varying vec3 vFacing;
         varying float vBlend;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vec4 surfacePosition = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           surfacePosition = instanceMatrix * surfacePosition;
         #endif
         vSurface = (modelMatrix * surfacePosition).xyz / ${TILE}.0;
         vFacing = abs(objectNormal);
         vBlend = ${second ? 'blend' : '0.0'};`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec2 drift;
         uniform sampler2D surface;
         uniform sampler2D surfaceB;
         varying vec3 vSurface;
         varying vec3 vFacing;
         varying float vBlend;`,
      )
      .replace(
        '#include <map_fragment>',
        `vec2 surfaceUv = vFacing.y > 0.5 ? vSurface.xz
           : vFacing.x > 0.5 ? vSurface.zy : vSurface.xy;
         surfaceUv += drift;
         diffuseColor *= mix(
           texture2D(surface, surfaceUv),
           texture2D(surfaceB, surfaceUv),
           vBlend
         );`,
      )
  }
  // Materials with and without a blend compile to different programs.
  material.customProgramCacheKey = () => (second ? 'surface-2' : 'surface-1')
  return material
}
