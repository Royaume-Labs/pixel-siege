/*
 * What every material of the map shares: the warm light of the lamps and
 * torches, baked in one texture seen from above, slow variations that hide the
 * tiling, and the wind on what grows. Hundreds of lamps cost one texture read:
 * no light is ever added to the scene.
 */
import * as THREE from "three"
import { GRID_HALF } from "@/game/world/royaume/config"
import { BEND, GUSTS } from "@/game/render/royaume/wind"

const SIZE = 640

/** Baked warm light: R its strength, G the height it comes from, B the share of it that flickers. */
export class LampLight {
  readonly #strength = new Float32Array(SIZE * SIZE)
  readonly #nervous = new Float32Array(SIZE * SIZE)
  readonly #height = new Float32Array(SIZE * SIZE)
  readonly spots: {
    x: number
    y: number
    z: number
    size: number
  }[] = []
  readonly #bytes = new Uint8Array(SIZE * SIZE * 4)
  readonly texture = new THREE.DataTexture(this.#bytes, SIZE, SIZE)

  add(x: number, y: number, z: number, radius: number, power = 1, halo = 1, flicker = 0) {
    if (halo) this.spots.push({ x, y, z, size: halo })
    const texel = (2 * GRID_HALF) / SIZE
    const cx = (x + GRID_HALF) / texel
    const cz = (z + GRID_HALF) / texel
    const r = radius / texel
    for (let iz = Math.max(0, Math.floor(cz - r)); iz < Math.min(SIZE, cz + r); iz++) {
      for (let ix = Math.max(0, Math.floor(cx - r)); ix < Math.min(SIZE, cx + r); ix++) {
        const k = 1 - Math.hypot(ix + 0.5 - cx, iz + 0.5 - cz) / r
        if (k <= 0) continue
        const i = iz * SIZE + ix
        const add = k * k * power
        this.#height[i] = (this.#height[i] * this.#strength[i] + y * add) / (this.#strength[i] + add)
        this.#strength[i] += add
        if (flicker) this.#nervous[i] += add
      }
    }
  }

  bake() {
    const data = this.#bytes
    for (let i = 0; i < SIZE * SIZE; i++) {
      data[i * 4] = Math.min(255, this.#strength[i] * 128)
      data[i * 4 + 1] = Math.min(255, Math.max(0, (this.#height[i] + 20) * 2.55))
      data[i * 4 + 2] = this.#strength[i] ? (this.#nervous[i] / this.#strength[i]) * 255 : 0
      data[i * 4 + 3] = 255
    }
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter
    this.texture.needsUpdate = true
  }
}

/** Uniforms every patched material shares by reference. */
export interface Shared {
  uTime: { value: number }
  uLamps: { value: THREE.Texture }
}

/** The light of a failing tube at a place: mostly on, with sudden gaps. */
export const FLICKER = /* glsl */ `
  float flicker(vec2 p, float t) {
    float s = fract(sin(dot(floor(p / 6.0), vec2(12.9898, 78.233))) * 43758.5);
    float beat = fract(sin(floor(t * 13.0 + s * 90.0) * 12.9898) * 43758.5);
    float calm = step(0.35, fract(t * 0.13 + s));

    return mix(beat > 0.45 ? 1.0 : 0.12, 0.94 + 0.06 * beat, calm);
  }`

const NOISE = /* glsl */ `
  float mapHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float mapNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mapHash(i), mapHash(i + vec2(1, 0)), f.x), mix(mapHash(i + vec2(0, 1)), mapHash(i + vec2(1, 1)), f.x), f.y);
  }`

export interface SurfaceOptions {
  /** Metres a point one metre up sways by in a gust; what grows only. */
  wind?: number
  /** Colours the ground by its slope and height instead of by its map. */
  terrain?: {
    grass: THREE.Texture
    rock: THREE.Texture
    snow: THREE.Texture
    dirt: THREE.Texture
  }
}

export const surface = (shared: Shared, parameters: THREE.MeshStandardMaterialParameters, { wind = 0, terrain }: SurfaceOptions = {}) => {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, ...parameters })
  material.customProgramCacheKey = () => `royaume-${wind > 0}-${Boolean(terrain)}`
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, {
      uWind: { value: wind },
    })
    if (terrain) Object.assign(shader.uniforms, {
      uGrass: { value: terrain.grass },
      uRock: { value: terrain.rock },
      uSnow: { value: terrain.snow },
      uDirt: { value: terrain.dirt },
    })
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime; uniform float uWind; varying vec3 vMapPos; varying vec3 vMapNormal;${wind > 0 ? GUSTS : ""}`,
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>${wind > 0 ? BEND : ""}`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 mapPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mapPos = instanceMatrix * mapPos;
        #endif
        vMapPos = (modelMatrix * mapPos).xyz;
        vMapNormal = normal;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime; uniform sampler2D uLamps; varying vec3 vMapPos; varying vec3 vMapNormal;
        ${terrain ? "uniform sampler2D uGrass; uniform sampler2D uRock; uniform sampler2D uSnow; uniform sampler2D uDirt;" : ""}${NOISE}${FLICKER}`,
      )
      .replace(
        "#include <map_fragment>",
        `${terrain ? TERRAIN : "#include <map_fragment>"}
        float mapVary = mapNoise(vMapPos.xz * 0.045 + vMapPos.y * 0.03) * 0.6 + mapNoise(vMapPos.xz * 0.17 + vMapPos.y * 0.11) * 0.4;
        diffuseColor.rgb *= 0.8 + mapVary * 0.36;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec4 lamp = texture2D(uLamps, vMapPos.xz / ${(2 * GRID_HALF).toFixed(1)} + 0.5);
        float lampY = lamp.g * 100.0 - 20.0;
        float lampFall = exp(-abs(vMapPos.y - lampY + 2.0) * 0.16);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.56, 0.22) * lamp.r * lampFall * 3.4 * mix(1.0, flicker(vMapPos.xz, uTime), lamp.b);`,
      )
  }

  return material
}

const TERRAIN = /* glsl */ `
  vec3 gN = normalize(cross(dFdx(vMapPos), dFdy(vMapPos)));
  gN *= sign(gN.y + 1e-4);
  vec3 gW = pow(abs(normalize(vMapNormal)), vec3(4.0)); gW /= gW.x + gW.y + gW.z;
  float far = smoothstep(500.0, 1100.0, length(vMapPos.xz));
  float gS = mix(0.125, 0.018, far);
  vec3 rock = texture2D(uRock, vMapPos.zy * gS).rgb * gW.x + texture2D(uRock, vMapPos.xz * gS).rgb * gW.y + texture2D(uRock, vMapPos.xy * gS).rgb * gW.z;
  vec3 grass = texture2D(uGrass, vMapPos.xz * 0.125).rgb;
  vec3 dirt = texture2D(uDirt, vMapPos.xz * 0.125).rgb;
  vec3 snow = texture2D(uSnow, vMapPos.xz * 0.03).rgb;
  float up = mix(normalize(vMapNormal).y, gN.y, 0.6);
  float broken = mix(mapNoise(vMapPos.xz * 0.3), mapNoise(vMapPos.xz * 0.012), far) * 0.16 + mapNoise(vMapPos.xz * 0.05) * mix(0.14, 0.06, far) + far * 0.03;
  vec3 soil = mix(grass, dirt, smoothstep(0.6, 0.78, mapNoise(vMapPos.xz * 0.06 + 7.0)) * (1.0 - far));
  float grassy = smoothstep(0.70, 0.78, up + broken - 0.12) * (1.0 - smoothstep(130.0, 230.0, vMapPos.y + broken * 260.0));
  vec3 ground = mix(rock, soil, grassy);
  float wet = smoothstep(-7.5, -11.0, vMapPos.y + broken * 4.0);
  ground = mix(ground, ground * vec3(0.42, 0.5, 0.46), wet);
  float snowy = smoothstep(170.0, 300.0, vMapPos.y + (broken - 0.15) * 420.0) * smoothstep(0.38, 0.62, up + broken * 0.6);
  diffuseColor.rgb *= mix(ground, snow, snowy);`
