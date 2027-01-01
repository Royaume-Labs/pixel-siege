/*
 * A blood-red dusk, its moon, and the light they give: one key from the
 * south-west that casts the shadows of the whole map, a moon that rims what
 * faces north-east, and the light of the sky. Nothing else lights the map:
 * its lamps are baked in a texture. Once the kingdom is freed, the night
 * turns to a dawn.
 */
import * as THREE from "three"
import type { Context } from "@/game/render/royaume/context"

export const FOG = new THREE.Color(0x35303c)
/** Density of the fog where the map is drawn whole. */
export const FOG_DENSITY = 0.00052
/** The exposure of the film the map was validated with. */
export const EXPOSURE = 1.15
/** Half side of the shadow map the map was validated with, in pixels. */
export const SHADOW_SIZE = 4096

/** Each colour of the sky, as the night is taken and as it is freed. */
const PAINT = {
  uLow: [
    new THREE.Color(0.3, 0.05, 0.06),
    new THREE.Color(0.62, 0.36, 0.3),
  ],
  uMid: [
    new THREE.Color(0.13, 0.01, 0.026),
    new THREE.Color(0.3, 0.3, 0.48),
  ],
  uHigh: [
    new THREE.Color(0.03, 0.008, 0.026),
    new THREE.Color(0.12, 0.22, 0.46),
  ],
  uCloud: [
    new THREE.Color(0.06, 0.014, 0.03),
    new THREE.Color(0.34, 0.3, 0.42),
  ],
  uLit: [
    new THREE.Color(0.42, 0.07, 0.045),
    new THREE.Color(0.95, 0.62, 0.5),
  ],
  uMoon: [
    new THREE.Color(0.86, 0.085, 0.045),
    new THREE.Color(0.92, 0.9, 0.86),
  ],
  uHalo: [
    new THREE.Color(0.75, 0.1, 0.06),
    new THREE.Color(0.9, 0.7, 0.6),
  ],
} as const

/** The lights of the dusk, and those of the dawn. */
const KEY = { colour: new THREE.Color(0xffdcc2), dawn: new THREE.Color(0xfff2e0), power: 3.1, dawnPower: 3.6 }
const MOON = { colour: new THREE.Color(0xff6a58), dawn: new THREE.Color(0xc8d4ff), power: 0.9, dawnPower: 0.5 }
const AIR = {
  sky: new THREE.Color(0xaab6d6),
  dawnSky: new THREE.Color(0xbfd4f0),
  ground: new THREE.Color(0x5a5048),
  dawnGround: new THREE.Color(0x6a6058),
  power: 2,
  dawnPower: 2.3,
}
const DAWN_FOG = new THREE.Color(0x6e6470)

const FRAGMENT = /* glsl */ `
  varying vec3 vD; uniform float uTime;
  uniform vec3 uLow, uMid, uHigh, uCloud, uLit, uMoon, uHalo;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return n(p) * 0.5 + n(p * 2.1 + 3.0) * 0.27 + n(p * 4.3 + 9.0) * 0.15 + n(p * 9.0) * 0.08; }
  void main() {
    vec3 d = normalize(vD);
    float y = max(d.y, 0.0);
    vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.3, y));
    c = mix(c, uHigh, smoothstep(0.22, 0.85, y));
    vec2 p = d.xz / (y + 0.16);
    float cloud = fbm(p * vec2(0.8, 1.7) + uTime * 0.006);
    float lit = fbm(p * vec2(0.8, 1.7) + uTime * 0.006 + 0.14);
    c = mix(c, uCloud, smoothstep(0.46, 0.72, cloud) * 0.75 * smoothstep(0.0, 0.1, y));
    c += uLit * max(cloud - lit, 0.0) * 2.6 * smoothstep(0.02, 0.14, y);
    vec3 m = normalize(vec3(0.56, 0.34, -0.8));
    float a = acos(clamp(dot(d, m), -1.0, 1.0));
    vec3 right = normalize(cross(m, vec3(0, 1, 0))); vec3 up = cross(right, m);
    vec2 q = floor(vec2(dot(d, right), dot(d, up)) / 0.0036) * 0.0036;
    float face = 0.72 + fbm(q * 34.0 + 4.0) * 0.75;
    c = mix(c, uMoon * face * (1.0 - a * 3.0), smoothstep(0.0655, 0.0635, length(q)) * step(0.0, dot(d, m)));
    c += uHalo * exp(-max(a - 0.06, 0.0) * 9.0) * 0.3;
    gl_FragColor = vec4(c, 1.0);
  }`

export interface Sky {
  /** The light that casts the shadows of the map. */
  readonly key: THREE.DirectionalLight
  /** The night to a dawn: `share` from 0 to 1. */
  liberate(share: number): void
  /** Half side of the shadow map in pixels, 0 for none: the shadows are drawn again at that size. */
  setShadows(size: number): void
}

export const buildSky = ({ root, shared }: Pick<Context, "root" | "shared">, fog: THREE.Color): Sky => {
  const paint = Object.fromEntries(Object.entries(PAINT).map(([name, [taken]]) => [name, { value: taken.clone() }]))
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(100, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime: shared.uTime, ...paint },
      vertexShader:
        "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: FRAGMENT,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -1
  root.add(dome)

  // A low warm key from the south-west models the faces the player looks at.
  const key = new THREE.DirectionalLight(KEY.colour, KEY.power)
  key.position.set(-420, 520, 460)
  root.add(key, key.target)
  Object.assign(key.shadow.camera, { left: -620, right: 620, top: 560, bottom: -560, near: 50, far: 1700 })
  key.shadow.normalBias = 0.7
  key.shadow.bias = -0.0004
  // The shadows of the map are drawn once, with everything there.
  key.shadow.autoUpdate = false

  // The moon rims what faces north-east.
  const moon = new THREE.DirectionalLight(MOON.colour, MOON.power)
  moon.position.set(560, 340, -800)
  const air = new THREE.HemisphereLight(AIR.sky, AIR.ground, AIR.power)
  root.add(moon, air)

  const between = (
    {
      colour,
      dawn,
      power,
      dawnPower,
    }: {
      colour: THREE.Color
      dawn: THREE.Color
      power: number
      dawnPower: number
    },
    light: THREE.DirectionalLight,
    share: number,
  ) => {
    light.color.copy(colour).lerp(dawn, share)
    light.intensity = power + (dawnPower - power) * share
  }

  return {
    key,
    liberate: (share) => {
      for (const [name, colours] of Object.entries(PAINT)) paint[name].value.copy(colours[0]).lerp(colours[1], share)
      between(KEY, key, share)
      between(MOON, moon, share)
      air.color.copy(AIR.sky).lerp(AIR.dawnSky, share)
      air.groundColor.copy(AIR.ground).lerp(AIR.dawnGround, share)
      air.intensity = AIR.power + (AIR.dawnPower - AIR.power) * share
      fog.copy(FOG).lerp(DAWN_FOG, share)
    },
    setShadows: (size) => {
      if (size <= 0) {
        key.castShadow = false
        return
      }
      if (key.castShadow && key.shadow.mapSize.x === size) return
      key.castShadow = true
      key.shadow.mapSize.set(size, size)
      key.shadow.map?.dispose()
      key.shadow.map = null
      key.shadow.needsUpdate = true
    },
  }
}
